CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(80) NOT NULL,
  email varchar(160) UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role varchar(20) NOT NULL DEFAULT 'participant' CHECK (role IN ('participant','admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE teams (
  id serial PRIMARY KEY,
  name varchar(80) UNIQUE NOT NULL,
  code char(3) UNIQUE NOT NULL
);

CREATE TABLE matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  home_team_id int NOT NULL REFERENCES teams(id),
  away_team_id int NOT NULL REFERENCES teams(id),
  stage varchar(50) NOT NULL,
  starts_at timestamptz NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','live','finished')),
  home_score int CHECK(home_score >= 0),
  away_score int CHECK(away_score >= 0),
  CHECK(home_team_id <> away_team_id)
);

CREATE TABLE predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  match_id uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  home_score int NOT NULL CHECK(home_score BETWEEN 0 AND 30),
  away_score int NOT NULL CHECK(away_score BETWEEN 0 AND 30),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  base_points int NOT NULL DEFAULT 0,
  early_points int NOT NULL DEFAULT 0,
  streak_points int NOT NULL DEFAULT 0,
  points int NOT NULL DEFAULT 0,
  UNIQUE(user_id, match_id)
);

CREATE TABLE rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(100) NOT NULL,
  owner_id uuid NOT NULL REFERENCES users(id),
  invite_code varchar(8) UNIQUE NOT NULL DEFAULT upper(substr(encode(gen_random_bytes(6),'hex'),1,8)),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE room_members (
  room_id uuid REFERENCES rooms(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(room_id,user_id)
);

CREATE INDEX idx_matches_starts_at ON matches(starts_at);
CREATE INDEX idx_predictions_user ON predictions(user_id);
CREATE INDEX idx_predictions_match ON predictions(match_id);
CREATE INDEX idx_room_members_user ON room_members(user_id);

INSERT INTO users(name,email,password_hash,role) VALUES
  ('Demo Player','demo@correo.com',crypt('demo123',gen_salt('bf')),'participant'),
  ('Ana Torres','ana@correo.com',crypt('demo123',gen_salt('bf')),'participant'),
  ('Luis Vega','luis@correo.com',crypt('demo123',gen_salt('bf')),'participant'),
  ('Administrador','admin@correo.com',crypt('admin123',gen_salt('bf')),'admin');

INSERT INTO teams(name,code) VALUES
  ('Perú','PER'),('Argentina','ARG'),('Brasil','BRA'),('España','ESP'),
  ('Francia','FRA'),('Alemania','GER'),('México','MEX'),('Japón','JPN');

INSERT INTO matches(home_team_id,away_team_id,stage,starts_at,status,home_score,away_score) VALUES
  ((SELECT id FROM teams WHERE code='ARG'),(SELECT id FROM teams WHERE code='FRA'),'Fecha 1',now()-interval '3 days','finished',2,1),
  ((SELECT id FROM teams WHERE code='BRA'),(SELECT id FROM teams WHERE code='GER'),'Fecha 1',now()-interval '2 days','finished',1,1),
  ((SELECT id FROM teams WHERE code='PER'),(SELECT id FROM teams WHERE code='MEX'),'Fecha 2',now()+interval '3 days','scheduled',null,null),
  ((SELECT id FROM teams WHERE code='ESP'),(SELECT id FROM teams WHERE code='JPN'),'Fecha 2',now()+interval '4 days','scheduled',null,null),
  ((SELECT id FROM teams WHERE code='FRA'),(SELECT id FROM teams WHERE code='BRA'),'Fecha 3',now()+interval '6 days','scheduled',null,null),
  ((SELECT id FROM teams WHERE code='GER'),(SELECT id FROM teams WHERE code='PER'),'Fecha 3',now()+interval '7 days','scheduled',null,null);

INSERT INTO predictions(user_id,match_id,home_score,away_score,submitted_at,base_points,early_points,points)
SELECT u.id,m.id,2,1,m.starts_at-interval '2 days',5,1,6 FROM users u,matches m
WHERE u.email='demo@correo.com' AND m.status='finished' AND m.home_score=2;
INSERT INTO predictions(user_id,match_id,home_score,away_score,submitted_at,base_points,early_points,points)
SELECT u.id,m.id,3,0,m.starts_at-interval '1 hour',3,0,3 FROM users u,matches m
WHERE u.email='ana@correo.com' AND m.status='finished' AND m.home_score=2;
INSERT INTO predictions(user_id,match_id,home_score,away_score,submitted_at,base_points,early_points,points)
SELECT u.id,m.id,1,1,m.starts_at-interval '2 days',5,1,6 FROM users u,matches m
WHERE u.email='luis@correo.com' AND m.status='finished' AND m.home_score=1;

WITH new_room AS (
  INSERT INTO rooms(name,owner_id,invite_code)
  SELECT 'Los del salón',id,'MUNDIAL1' FROM users WHERE email='demo@correo.com' RETURNING id
)
INSERT INTO room_members(room_id,user_id)
SELECT new_room.id,users.id FROM new_room CROSS JOIN users WHERE users.role='participant';
