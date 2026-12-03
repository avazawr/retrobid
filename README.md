# RetroBid

RetroBid is a NestJS recap project: an auction API for reselling used retro technology, such as consoles, synthesizers, and cameras.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

### Frage zu meiner Lösung für `owner_name`

Im POST-Service sollte laut Aufgabenstellung eine Auktion inklusive `owner_name` zurückgegeben werden.

Einen zusätzlichen Abruf des Users aus der Datenbank hielt ich für unnötig, da ich seine Daten bereits über das Token hatte. Deshalb gebe ich Folgendes zurück:

```typescript
// aauctions/auctions.service.ts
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
