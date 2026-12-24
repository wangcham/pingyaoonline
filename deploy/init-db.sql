-- Only executed by the official Postgres image on a fresh data volume.
\getenv game_password GAME_DB_PASSWORD
CREATE ROLE pingyao LOGIN PASSWORD :'game_password';
GRANT CREATE ON DATABASE pingyao TO pingyao;
