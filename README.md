# Equipment Checkout

[![CI](https://github.com/PixelatedCodingAdventures/CIS-272/actions/workflows/ci.yml/badge.svg)](https://github.com/PixelatedCodingAdventures/CIS-272/actions/workflows/ci.yml)

A full-stack web application for managing equipment inventory, user accounts, equipment checkouts, returns, overdue loans, and borrowing history.

Developed for CIS 272 – Agile Software Development at Spokane Community College during Fall 2026.

## Live Application

- **Application:** https://www.equipmentcheckout.online
- **Health Check:** https://www.equipmentcheckout.online/health
- **Target Release:** v1.0.0

### Dashboard and Navigation

- Administrative dashboard with equipment and loan statistics.
- Overdue loan notifications.
- Role-specific navigation and account controls.
- Consistent application styling and reusable UI components.

### Equipment Management

- Search and filter equipment inventory.
- View, add, edit, and delete eligible equipment records.
- Track unique asset tags, descriptions, and locations.
- Manage equipment availability and physical condition.
- View individual equipment details and loan history.

### Loan Management

- Check out equipment using searchable equipment and borrower selectors.
- Automatically populate a default return date.
- View active, overdue, and all loans.
- Process equipment returns.
- Record return conditions and optional notes.
- Prevent multiple active loans for the same equipment item.

### User Management

- Search and filter registered users.
- Create and manage user accounts.
- Assign application roles.
- Activate and deactivate accounts.
- View individual borrower details and borrowing history.

### Borrower Functionality

- Browse equipment inventory.
- View personal active and overdue loans.
- Review checkout dates, due dates, and loan statuses.

### Equipment Management

- View, add, edit, and delete equipment.
- Track unique asset tags, descriptions, and locations.
- Manage equipment availability and physical condition.
- View individual equipment checkout and return history.

### Loan Management

- Check out equipment to borrowers.
- Assign and track return dates.
- Process equipment returns.
- Record return conditions and optional notes.
- View active and overdue equipment loans.
- Prevent multiple active loans for the same equipment item.

### User Management

- Create and manage user accounts.
- Assign application roles.
- Activate and deactivate accounts.
- View individual borrower loans and borrowing history.

### Borrower Functionality

- View equipment inventory.
- View personal active and overdue loans.
- Review checkout dates, due dates, and loan statuses.

## User Roles

| Role            | Responsibilities                                          |
| --------------- | --------------------------------------------------------- |
| Borrower        | View equipment and personal loans                         |
| Lab Staff       | Manage equipment, borrower accounts, loans, and returns   |
| Department Lead | Administrative access, including staff account management |

Lab staff can manage borrower accounts. Only department leads can create,
edit, or delete staff accounts or assign staff roles. Account status and role
are checked on each authenticated API request. Users cannot delete their own
accounts.

## Screenshots

Application screenshots are available in the
[Documentation Screenshots](docs/screenshots/) directory.

## Technology Stack

| Category                | Technology                           |
| ----------------------- | ------------------------------------ |
| Frontend                | React 19, Vite 8, React Router 7     |
| Backend                 | Node.js, Express 5                   |
| Database                | MySQL 8.0                            |
| Authentication          | Express sessions, bcrypt             |
| Session Storage         | SQLite                               |
| Development Environment | Docker, Docker Compose               |
| Testing                 | Jest, Supertest, Node.js Test Runner |
| Code Quality            | ESLint, Prettier                     |
| Continuous Integration  | GitHub Actions                       |
| Production Hosting      | OVHcloud VPS, Ubuntu Linux           |
| Process Management      | Forever                              |

## Getting Started

### Prerequisites

Install the following:

- Git
- Docker Desktop
- Node.js 22 or a compatible later version
- npm

Node.js and npm are required to run the React development server directly on the host computer.

### 1. Clone the Repository

```bash
git clone https://github.com/PixelatedCodingAdventures/CIS-272.git
cd CIS-272
```

For development work, check out the development branch:

```bash
git checkout develop
```

### 2. Install Dependencies

```bash
npm ci
```

### 3. Configure Environment Variables

The `.env.example` file documents the local database and server configuration.

Create a local environment file:

```bash
cp .env.example .env
```

| Variable        | Purpose             | Development Value  |
| --------------- | ------------------- | ------------------ |
| WEB_SERVER_PORT | Express server port | 3000               |
| DB_HOST         | Database hostname   | 127.0.0.1          |
| DB_PORT         | MySQL port          | 3306               |
| DB_USER         | Database username   | testuser           |
| DB_PASSWORD     | Database password   | testpassword       |
| DB_NAME         | Database name       | equipment_checkout |

Additional application configuration:

| Variable       | Purpose                        |
| -------------- | ------------------------------ |
| SESSION_SECRET | Express session signing secret |
| NODE_ENV       | Application environment        |
| VITE_API_URL   | Frontend API base URL          |

The values above are intended for local development. Production credentials must be configured separately.

Docker Compose provides the database and server environment variables required by its containers.

Never commit actual production credentials or the `.env` file.

### 4. Start the Backend and Database

Start Docker Desktop, then run:

```bash
docker compose up -d --build
```

Docker Compose automatically:

- Builds the Node.js application container.
- Starts the MySQL 8.0 database container.
- Initializes the application database.
- Waits for MySQL to become healthy.
- Applies pending database migrations.
- Starts the Express backend.

Verify that the containers are running:

```bash
docker compose ps
```

### 5. Seed Development Data

To populate the local database with demonstration data, run:

```bash
docker compose exec app npm run seed
```

Database seeding is separate from schema migrations and should only be performed in a development or demonstration environment.

The seed runner prevents execution when `NODE_ENV` is set to `production`.

Do not seed the production database.

### 6. Start the Frontend

From the project root:

```bash
npm run dev
```

Open the React application in a browser.

| Service         | URL                          |
| --------------- | ---------------------------- |
| React Frontend  | http://localhost:5173        |
| Express Backend | http://localhost:3000        |
| Health Check    | http://localhost:3000/health |

The health endpoint should return:

```json
{
  "app": "up",
  "database": "up"
}
```

### 7. Stop the Application

Stop the Vite development server using `Ctrl+C`.

Stop the Docker containers:

```bash
docker compose down
```

Database records are preserved in the Docker volume.

## Database

The application uses MySQL 8.0 as its primary relational database.

### Primary Tables

| Table             | Purpose                                                       |
| ----------------- | ------------------------------------------------------------- |
| users             | User accounts, credentials, roles, and account status         |
| equipment         | Inventory records, asset tags, locations, and conditions      |
| loans             | Equipment checkout, due dates, returns, and borrowing history |
| schema_migrations | Tracks completed database migrations                          |
| app_setup         | Initial application setup                                     |

### Data Integrity

The database enforces:

- Unique user email addresses.
- Unique equipment asset tags.
- Valid user and equipment references.
- Valid checkout, due, and return dates.
- A maximum of one active loan per equipment item.
- Referential integrity for historical loan records.

### Database Migrations

| Migration                          | Purpose                               |
| ---------------------------------- | ------------------------------------- |
| 001_initial.sql                    | Initial application setup             |
| 002_create_users.sql               | User account table                    |
| 003_create_equipment.sql           | Equipment inventory table             |
| 004_create_loans.sql               | Loan table and relational constraints |
| 005_add_admin_user.sql             | Initial administrative account        |
| 009_add_return_condition_notes.sql | Return condition notes                |
| 010_add_equipment_location.sql     | Equipment location                    |
| 011_change_loan_due_date.sql       | Calendar-based loan due dates         |

Migrations run automatically when the Docker application starts.

To run migrations manually:

```bash
npm run migrate
```

The migration runner processes SQL files in filename order and skips migrations already recorded in `schema_migrations`.

### Resetting the Local Database

To completely recreate the local Docker database:

```bash
docker compose down -v
docker compose up -d --build
```

If demonstration data is needed afterward:

```bash
docker compose exec app npm run seed
```

**Warning:** The `-v` option permanently deletes data stored in the local Docker database volume. Never use database reset procedures against the production database.

## Testing

Start the backend and database before running database-dependent tests.

### Run Automated Tests

```bash
npm test
```

Alternatively, run the Jest tests inside Docker:

```bash
docker compose exec app npm test
```

### Run Utility Regression Tests

```bash
npm run test:dates
npm run test:loan-display
```

### Test Coverage Areas

- Application and database health.
- Database schema and constraints.
- User management.
- Equipment management.
- Equipment checkout and return.
- Borrower-specific loan access.
- Equipment history.
- Overdue equipment.
- Role-based authorization.
- Date formatting.
- Shared loan display utilities.

## Code Quality

Run ESLint:

```bash
npm run lint
```

Format the repository:

```bash
npm run format
```

Verify formatting:

```bash
npm run format:check
```

Create a production frontend build:

```bash
npm run build
```

The generated frontend build is stored in `dist/`.

## Continuous Integration

GitHub Actions runs automated verification on pushes and pull requests targeting `main` and `develop`.

The CI pipeline uses Ubuntu, Node.js 22, and MySQL 8.0.

Verification stages:

1. Check out the repository.
2. Configure Node.js.
3. Install dependencies.
4. Run database migrations.
5. Run Jest tests.
6. Run date regression tests.
7. Run loan display utility tests.
8. Run ESLint.
9. Verify Prettier formatting.
10. Build the React frontend.

Workflow: [GitHub Actions CI](.github/workflows/ci.yml)

## Project Structure

```text
CIS-272/
├── .github/
│   └── workflows/
├── controllers/
├── docs/
│   ├── adr/
│   ├── retro/
│   ├── architecture.md
│   ├── ai-usage.md
│   ├── release-notes.md
│   ├── ui-design-system.md
│   └── user-guide.md
├── helpers/
├── middleware/
├── migrations/
├── public/
├── routes/
├── seed/
├── src/
│   ├── assets/
│   ├── components/
│   ├── context/
│   ├── utils/
│   ├── api.js
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── tests/
├── .env.example
├── app.js
├── server.js
├── db.js
├── migrate.js
├── seed.js
├── reset-database.js
├── Dockerfile
├── compose.yaml
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

For additional technical information, see the [Application Architecture](docs/architecture.md).

## Production Deployment

The documented production environment uses an OVHcloud VPS running Ubuntu Linux with Node.js 24, Express, MySQL 8.0, and Forever.

Docker is used separately for local development and testing.

### Initial Server Setup

Update the Ubuntu package list and install curl:

```bash
sudo apt update
sudo apt install -y curl
```

Install Node.js 24:

```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs
```

Install and start MySQL:

```bash
sudo apt install mysql-server -y
sudo systemctl enable mysql
sudo systemctl start mysql
```

Install Forever:

```bash
sudo npm install -g forever
```

### Configure the Production Database

Open the MySQL console:

```bash
sudo mysql
```

Create the application database and database user for a new installation:

```sql
CREATE DATABASE equipment_checkout;

CREATE USER 'YOUR_DB_USER'@'localhost'
IDENTIFIED BY 'YOUR_SECURE_PASSWORD';

GRANT ALL PRIVILEGES
ON equipment_checkout.*
TO 'YOUR_DB_USER'@'localhost';

FLUSH PRIVILEGES;
```

Replace the placeholders with the appropriate production credentials.

Do not recreate an existing production database.

### Deploy the Application

For a new installation:

```bash
git clone https://github.com/PixelatedCodingAdventures/CIS-272.git
cd CIS-272
git checkout main
npm ci
```

Configure the production environment variables using `.env.example` as a reference.

Configure the frontend API base URL for the production environment before building the React application.

Apply pending migrations:

```bash
npm run migrate
```

Build the frontend:

```bash
npm run build
```

The production server must be configured to serve the generated React build, support client-side routing, and preserve the Express API endpoints.

Start the application using the configured production entry point.

The documented Forever commands are:

```bash
forever start server.js
forever list
```

To stop the application:

```bash
forever stop server.js
```

Forever does not automatically configure application startup after a server reboot. Additional server configuration is required for automatic startup.

### Deployment Verification

Verify the live application:

https://www.equipmentcheckout.online

Verify the application and database health:

https://www.equipmentcheckout.online/health

Expected health response:

```json
{
  "app": "up",
  "database": "up"
}
```

Verify authentication and the required application workflows after deployment.

### Production Updates

Production updates must be coordinated with the team member responsible for the VPS.

Before applying an update:

- Verify that the release has passed CI and peer review.
- Confirm the production environment configuration.
- Back up the database before schema changes.
- Apply pending migrations.
- Build the updated frontend.
- Restart the application using the established server configuration.
- Verify the application and health endpoint.

Never run development seed or database reset procedures against production.

## Development Workflow

### Branches

| Branch        | Purpose                                                   |
| ------------- | --------------------------------------------------------- |
| main          | Production and release-ready code                         |
| develop       | Development and integration                               |
| Task branches | Individual stories, fixes, refactoring, and documentation |

### Contributing

1. Check out develop.
2. Pull the latest changes.
3. Create a branch for the assigned issue.
4. Implement the required changes.
5. Test the application.
6. Create meaningful commits.
7. Push the branch.
8. Open a pull request targeting develop.
9. Complete peer review and CI verification.
10. Merge approved changes.

Example:

```bash
git checkout develop
git pull
git checkout -b feature/assigned-task
```

Use branch names appropriate to the assigned work.

### Definition of Done

A task is considered complete when:

- Acceptance criteria are satisfied.
- Required tests are written and passing.
- Code is reviewed and approved.
- GitHub Actions CI passes.
- Documentation is updated where necessary.
- Approved changes are integrated into the appropriate branch.

## Documentation

| Document                                     | Description                                                   |
| -------------------------------------------- | ------------------------------------------------------------- |
| [User Guide](docs/user-guide.md)             | Application usage and role-specific workflows                 |
| [Architecture](docs/architecture.md)         | Technical design and application structure                    |
| [Release Notes](docs/release-notes.md)       | Features, improvements, limitations, and release verification |
| [AI Usage](docs/ai-usage.md)                 | AI-assisted development disclosure                            |
| [UI Design System](docs/ui-design-system.md) | Shared styles, components, and implementation examples        |
| [Architectural Decision Records](docs/adr/)  | Major technology and infrastructure decisions                 |
| [Sprint Retrospectives](docs/retro/)         | Sprint outcomes and team improvements                         |
| [Sprint 0 Documents](docs/)                  | Product selection, statement of work, and team charter        |
| [Application Screenshots](docs/screenshots/) | Final application screenshots                                 |

## Known Limitations and Future Improvements

- Borrowers cannot independently process equipment checkouts or returns.
- Lab Staff and Department Lead currently share administrative permissions.
- Automated overdue notifications are not included.
- Equipment reservations are not included.
- Barcode and QR code scanning are not included.
- Advanced reporting and analytics are not included.

Additional release limitations and potential future improvements are documented in the [Release Notes](docs/release-notes.md).

## Troubleshooting

### Docker Containers Are Not Running

Verify that Docker Desktop is running:

```bash
docker compose ps
```

Review container logs:

```bash
docker compose logs
```

### Database Connection Failure

- Verify that the MySQL container is running.
- Verify the database configuration.
- Check whether port 3306 is already in use.
- Verify that the database health check passes.

### Frontend Cannot Connect to the Backend

- Verify that the Express application is running.
- Verify the API base URL configuration.
- Check the backend health endpoint.
- Verify that the frontend is running on the expected development port.

### Automated Tests Fail

- Verify that the database is running.
- Verify that all migrations have completed.
- Review the failing test output.
- Verify the local environment variables.

## Development Team

| Team Member       | GitHub                                                                    |
| ----------------- | ------------------------------------------------------------------------- |
| Cristian Phillips | [cristian-phillips](https://github.com/cristian-phillips)                 |
| Rolin Olvera      | [PixelatedCodingAdventures](https://github.com/PixelatedCodingAdventures) |
| James Theodorson  | [jetheodorson](https://github.com/jetheodorson)                           |
| Inessa Baraniuk   | [planktonisa](https://github.com/planktonisa)                             |

## Academic Project

**Course:** CIS 272 – Agile Software Development

**Institution:** Spokane Community College

**Term:** Fall 2026

This application was developed collaboratively using Agile development practices, sprint planning, version control, peer reviews, automated testing, continuous integration, and incremental delivery.

AI-assisted development is documented in [AI Usage](docs/ai-usage.md).
