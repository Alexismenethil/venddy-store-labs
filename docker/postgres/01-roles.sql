-- Solo para el entorno local. En producción los roles se crean en el proveedor con sus propias credenciales.

CREATE ROLE venddy_app LOGIN PASSWORD 'venddy_app_local_2026'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS NOREPLICATION;

GRANT CONNECT ON DATABASE venddy TO venddy_app;
ALTER DEFAULT PRIVILEGES FOR ROLE venddy_propietario IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO venddy_app;
ALTER DEFAULT PRIVILEGES FOR ROLE venddy_propietario IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO venddy_app;

CREATE DATABASE venddy_pruebas OWNER venddy_propietario;

\connect venddy_pruebas

GRANT CONNECT ON DATABASE venddy_pruebas TO venddy_app;
ALTER DEFAULT PRIVILEGES FOR ROLE venddy_propietario IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO venddy_app;
ALTER DEFAULT PRIVILEGES FOR ROLE venddy_propietario IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO venddy_app;
