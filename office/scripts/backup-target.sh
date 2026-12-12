# Sourced by the backup and restore commands. Keep SQL and Storage on the same target.
if [[ -n "${SUPABASE_DB_URL:-}" ]]; then
  : "${NEXT_PUBLIC_SUPABASE_URL:?Set the hosted project URL explicitly}"
  : "${SUPABASE_SECRET_KEY:?Set the hosted project key explicitly}"
else
  # Do not let .env.local or a hosted deployment environment select the file store.
  status=$(npx supabase status -o json 2>/dev/null)
  NEXT_PUBLIC_SUPABASE_URL=$(node -e '
    const {API_URL,DB_URL}=JSON.parse(require("fs").readFileSync(0,"utf8"));
    if (!["http://127.0.0.1:54321","http://localhost:54321"].includes(API_URL) ||
        !["localhost:54322","127.0.0.1:54322"].includes(new URL(DB_URL).host)) process.exit(1);
    process.stdout.write(API_URL)' <<< "$status")
  SUPABASE_SECRET_KEY=$(node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(0,"utf8")).SECRET_KEY)' <<< "$status")
  unset status
  export NEXT_PUBLIC_SUPABASE_URL SUPABASE_SECRET_KEY
fi
