#!/usr/bin/env bash
# Runs all migrations + RLS tests on a LOCAL scratch PostgreSQL (>=15) database.
# Usage: PGHOST=... PGUSER=postgres supabase/tests/run_local.sh   (needs psql + a superuser)
# This uses a Supabase STUB (00_supabase_stub.sql); it is NOT a test of a real Supabase project.
set -euo pipefail
DB="${ATRIA_TEST_DB:-atria_rls_test}"
HERE="$(cd "$(dirname "$0")" && pwd)"
psql -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists ${DB}" -c "create database ${DB}"
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$HERE/00_supabase_stub.sql"
for f in "$HERE"/../migrations/*.sql; do echo "applying $(basename "$f")"; psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f"; done
psql -q -A -t -F ' | ' -v ON_ERROR_STOP=1 -d "$DB" -f "$HERE/rls_tests.sql" | tee /tmp/atria_rls_results.txt
! grep -q '^FAIL' /tmp/atria_rls_results.txt
