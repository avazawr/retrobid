# RetroBid

RetroBid is a NestJS recap project: an auction API for reselling used retro technology, such as consoles, synthesizers, and cameras.

## Project setup

```bash
$ npm install
```

### Environment Setup

The application requires the following environment variables:

1. Copy `.env.example` to `.env`.
2. Configure the variables:

   ```env
   DATABASE_PATH=./database.sqlite
   TYPEORM_SYNCHRONIZE=true
   JWT_SECRET=your-secret-key
   ```

DATABASE_PATH – path to the SQLite database file.

TYPEORM_SYNCHRONIZE – enables automatic database schema synchronization.

JWT_SECRET – secret key used to sign JWT tokens. Replace the example value with your own secret.

### Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

### Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

### API Documentation

Swagger UI is available at `/api` when the application is not running in production.

It allows you to explore and test the API directly from your browser.

**Authentication in Swagger:**

1. Register a user using `POST /auth/register`.
2. Log in using `POST /auth/login` and copy the returned `accessToken`.
3. Click **Authorize** in Swagger UI and enter the token.
4. Swagger automatically includes the Bearer token in requests to protected endpoints.

**API Routes**

| Method | Path                 | Authentication |
| ------ | -------------------- | -------------- |
| POST   | `/auth/register`     | No             |
| POST   | `/auth/login`        | No             |
| POST   | `/auctions`          | Yes            |
| GET    | `/auctions`          | No             |
| GET    | `/auctions/:id`      | No             |
| PATCH  | `/auctions/:id`      | Yes            |
| DELETE | `/auctions/:id`      | Yes            |
| GET    | `/auctions/my-bids`  | Yes            |
| GET    | `/auctions/:id/bids` | Yes            |
| POST   | `/auctions/:id/bids` | Yes            |

`Yes` means a valid JWT Bearer token is required.

## Design Decisions

**1. Auction and User Relationship**

Auctions reference their owner through a `ManyToOne` relationship. Bids also reference users and auctions. This keeps the database structure normalized and allows retrieving related information through TypeORM relations.

**2. Current Price Calculation**

The current price is calculated from the highest bid rather than stored separately in the auction entity. If an auction has no bids, its starting price is used. This avoids storing redundant data and prevents inconsistencies between the current price and actual bids.

**3. Separation of Business Logic and API Responses**

Business logic is handled in services, while controllers are responsible for handling HTTP requests and returning response DTOs. This keeps the business logic independent of the API response format and allows the same service methods to be reused.

# Development History and Questions

## Frage zu meiner Lösung für `owner_name`

Im POST-Service sollte laut Aufgabenstellung eine Auktion inklusive `owner_name` zurückgegeben werden.

Einen zusätzlichen Abruf des Users aus der Datenbank hielt ich für unnötig, da ich seine Daten bereits über das Token hatte. Deshalb gebe ich Folgendes zurück:

```typescript
// auctions/auctions.service.ts
const savedAuction = await this.auctions.save(new_auction); // Enthält kein owner_name.

return {
  ...savedAuction,
  owner_name: owner.username,
};
```

Bei GET-Anfragen soll jedoch einfach das `AuctionResponseDto` zurückgegeben werden.

Damit beides funktioniert, habe ich folgende Lösung gefunden:

```typescript
// auctions/dto/auction-response.dto.ts
@Expose()
@Transform(({ obj }) => obj.owner?.username ?? obj.owner_name)
owner_name: string;
```

Allerdings erscheint mir diese Lösung etwas umständlich und nicht intuitiv.

**Frage: Ist das so in Ordnung, oder wäre es besser, im POST-Service eine zusätzliche Datenbankabfrage durchzuführen?**

## currentPriceInCents and bidCount

Es wurde entschieden, keine separaten Felder zur `Auction`-Entity hinzuzufügen, um zu vermeiden, dass bei jedem erfolgreichen Gebot zwei Tabellen synchronisiert werden müssen.

Dafür musste das `Bid`-Repository in den `AuctionsService` injiziert werden, um eine zirkuläre Abhängigkeit zu vermeiden.

Ich möchte Feedback dazu erhalten, ob dieser Ansatz sinnvoll ist und, falls nicht, welche Alternativen es gibt.

Da die Gebotsstatistik separat abgefragt werden musste, führte die ursprüngliche Implementierung von `getAllAuctions()` zu einer zu großen Anzahl von Datenbankabfragen:

```typescript
async getAllAuctions(): Promise<AuctionWithStats[]> {
  const auctions = await this.auctions.find({
    relations: {
      owner: true,
    },
  });

  return Promise.all(auctions.map((auction) => this.addStats(auction)));
}
```

Eine Lösung wurde mithilfe des `QueryBuilder` gefunden. Allerdings verstehe ich noch nicht vollständig, wie dieser funktioniert.

```typescript
private async getAllBidStats(): Promise<
    Map<string, { bidCount: number; currentPriceInCents: number }>
  > {
    const rows = await this.bids
      .createQueryBuilder('bid')
      .innerJoin('bid.auction', 'auction')
      .select('auction.id', 'auctionId')
      .addSelect('COUNT(bid.id)', 'bidCount')
      .addSelect('MAX(bid.amountInCents)', 'currentPriceInCents')
      .groupBy('auction.id')
      .getRawMany();

    return new Map(
      rows.map((row) => [
        row.auctionId,
        {
          bidCount: Number(row.bidCount),
          currentPriceInCents: Number(row.currentPriceInCents),
        },
      ]),
    );
  }

  async getAllAuctions(): Promise<AuctionWithStats[]> {
    const auctions = await this.auctions.find({
      relations: {
        owner: true,
      },
    });

    const stats = await this.getAllBidStats();

    return auctions.map((auction) => {
      const bidStats = stats.get(auction.id);

      return {
        ...auction,
        bidCount: bidStats?.bidCount ?? 0,
        currentPriceInCents:
          bidStats?.currentPriceInCents ?? auction.startingPriceInCents,
      };
    });
  }
```

Ich habe eine Frage: Wie löst man solche Aufgaben in realen Projekten?

## **status** und **maxPrice**

Nach der Implementierung der Filterung habe ich `QueryBuilder` direkt in der Service-Methode `getAllAuctions` verwendet.

Die Methode `getAllBidStats` aus der vorherigen Aufgabe wurde dadurch überflüssig und entfernt.

**Hinweis:** Aufgrund des Zeitmangels habe ich für das Schreiben der Tests in dieser Phase KI verwendet.

## Winner

Bei der Implementierung der Winner-Funktion wurde deutlich, dass die Methode `getAllBidStats` zu umfangreich und schwer verständlich geworden war.

Außerdem gab es Code-Duplikationen: Die Berechnung und Ergänzung zusätzlicher Felder für `findById` und `getAllAuctions` waren in unterschiedlichen Methoden implementiert und wurden unterschiedlich ausgeführt.

Daher wurde ein Refactoring durchgeführt.

**Ergebnis:**

- Eine gemeinsame Methode `addStats` für beide Anwendungsfälle.
- `addStats` greift nicht auf die Datenbank zu.

```typescript
private addStats(auction: Auction): AuctionWithStats {
    let bidCount = this.calcBidsCount(auction);
    let currentPriceInCents = this.calcCurrentPriceInCents(auction);
    let winner = this.calcWinner(auction);

    return {
      ...auction,
      bidCount,
      currentPriceInCents,
      winner,
    };
  }
  private calcBidsCount(auction: Auction): number {
    return auction.bids.length;
  }
  private calcCurrentPriceInCents(auction: Auction): number {
    const maxBid = Math.max(
      auction.startingPriceInCents,
      ...auction.bids.map((bid) => bid.amountInCents),
    );
    return maxBid;
  }
```
