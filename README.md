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

### Docker

The project has been adapted to support Docker deployment.

#### Prerequisites

- Docker Desktop (Windows/macOS) or Docker Engine (Linux).
- A running PostgreSQL database accessible from the Docker container.

#### 1. Configure environment variables

Create a `.env.docker` file in the project root directory. You can use `.env.docker.example` as a template.

Configure the required variables:

```env
DATABASE_URL=postgres://postgres:postgres@host.docker.internal:5432/retrobid
JWT_SECRET=your-local-secret-key-at-least-32-characters-long
PORT=4000
```

Adjust the database connection details to match your PostgreSQL setup.

**Note:** When connecting to PostgreSQL running on the host machine, use `host.docker.internal` instead of `localhost`. Inside a container, `localhost` refers to the container itself.

#### 2. Build the Docker image

From the project root directory, run:

```bash
docker build -t retrobid .
```

This creates a Docker image named `retrobid`.

#### 3. Run the container

Start the application using:

```bash
docker run --name retrobid --env-file .env.docker -p 4000:4000 -d retrobid
```

The application will be available at:

http://localhost:4000

#### 4. Check container status and logs

Check whether the container is running:

```bash
docker ps
```

View application logs:

```bash
docker logs retrobid
```

Follow the logs in real time:

```bash
docker logs -f retrobid
```

#### 5. Stop and restart the container

Stop the application:

```bash
docker stop retrobid
```

Start it again:

```bash
docker start retrobid
```

#### 6. Remove the container

To remove the container after stopping it:

```bash
docker rm retrobid
```

To rebuild the image after changing the application code, remove the old container, rebuild the image, and create a new container using the commands above.

**Note:** The `.env.docker` file contains local configuration and secrets. It must not be committed to Git. Use `.env.docker.example` as a template instead.

#### 7. Start App end DB in containers

```bash
docker compose --profile container up -d app-container
```
