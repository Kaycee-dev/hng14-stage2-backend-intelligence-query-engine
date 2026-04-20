CREATE TABLE IF NOT EXISTS profiles (
  id                   UUID PRIMARY KEY,
  name                 VARCHAR(255) NOT NULL UNIQUE,
  gender               VARCHAR(16) NOT NULL,
  gender_probability   NUMERIC(4,3) NOT NULL,
  age                  INTEGER NOT NULL,
  age_group            VARCHAR(16) NOT NULL,
  country_id           VARCHAR(2) NOT NULL,
  country_name         VARCHAR(255) NOT NULL,
  country_probability  NUMERIC(4,3) NOT NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS profiles_gender_idx
  ON profiles (gender);

CREATE INDEX IF NOT EXISTS profiles_age_group_idx
  ON profiles (age_group);

CREATE INDEX IF NOT EXISTS profiles_country_id_idx
  ON profiles (country_id);

CREATE INDEX IF NOT EXISTS profiles_age_idx
  ON profiles (age);

CREATE INDEX IF NOT EXISTS profiles_gender_probability_idx
  ON profiles (gender_probability);

CREATE INDEX IF NOT EXISTS profiles_country_probability_idx
  ON profiles (country_probability);

CREATE INDEX IF NOT EXISTS profiles_created_at_idx
  ON profiles (created_at);

