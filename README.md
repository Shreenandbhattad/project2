CrowdMap Prototype - Final corrected package

This is the final corrected scaffold, ready to run with Docker Desktop.
Notes:
- Frontend is exposed on host port 3000, mapped to Vite inside container (5173).
- Database init runs automatically on first startup.
- If you need a fresh DB, remove the named docker volume before starting.

Quick run:
1. Open a terminal in this folder.
2. (Optional) docker compose down && docker volume rm crowdmap-final_db-data
3. docker compose up --build
4. Frontend: http://localhost:3000
   Backend health: http://localhost:4000/api/health
open a terminal and go to the project root (where docker-compose.yml is):

cd /path/to/crowmap_extracted


(Optional) copy env examples if you want to tweak them locally:

cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env


build and start everything:

docker compose up --build


If your system uses the old CLI:

docker-compose up --build


What to expect

Frontend available at: http://localhost:3000

Backend API health: http://localhost:4000/api/health

Postgres/PostGIS listens on host port 5432, DB name crowdmap, user postgres, password postgres

The DB is initialized automatically from backend/db.sql on first start

Stopping and resetting the DB

docker compose down
# remove the named volume if you need a fresh DB
docker volume rm <projectname>_db-data
# or identify the volume name with `docker volume ls`


Manual way — run services individually (for debugging / development