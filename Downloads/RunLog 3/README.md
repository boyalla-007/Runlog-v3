# RunLog 3.0 prototype

## Try it now

Open RunLog.html in a browser. Select **Try simulation**, wait several seconds, pause, resume and finish. Choose Save run and open the new History entry to export a GPX. Use Goals for pace, distance, weekly volume and spoken cues. Demo history and goals live in browser storage. Sample data uses relative dates. No credentials are required.

## Use accounts and the backend

Use one of the following from the extracted project directory.

- With Docker Desktop running, use `docker compose up --build`. The first build downloads dependencies. Use `docker compose down` to stop. Data persists in a separate MongoDB volume.
- With MongoDB running locally on port 27017 and Java 17 installed, use `java -jar RunLog.jar`. On macOS, select Java 17 with `export JAVA_HOME=$(/usr/libexec/java_home -v 17)` and run `"$JAVA_HOME/bin/java" -jar RunLog.jar`.
- To rebuild after editing source, run `mvn clean package` with JDK 17 and start the JAR under target. The standalone demo is a snapshot of index.html with the CSS and JS inlined.

Visit http://localhost:8080/ and choose Sign in → Create account. The initial dashboard is always a demo until login. Demo records never migrate to an account. The default database is runlog_prototype. The development signing key is temporary, so restarting the backend may require signing in again. The JWT lasts six hours. Swagger is at /swagger-ui/index.html.

## Optional server settings

Keep secrets outside source control. Use shell environment variables or an ignored .env file with Compose. Restart the app after changes.

- Strava needs STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_REDIRECT_URI (the exact app root, e.g. http://localhost:8080/), and STRAVA_TOKEN_KEY (32 ASCII bytes, generate with `openssl rand -hex 16`). Register the matching callback domain with Strava. Preserve the token key across restarts. In the account menu choose Strava sync, authorize in the same tab, and import. Each batch scans 100 activities and skips previously imported activity IDs for this account. Manual duplicates and subsequent remote edits are not reconciled. Forget tokens clears local credentials. Revoke app access on Strava to remove authorization. Automatic webhooks are not included.
- AI cues need OPENAI_API_KEY and optionally COACH_MODEL. The default is gpt-4.1-mini. Enable AI in Goals. Real GPS sessions beyond 100 m can request a short cue. The server sends numeric live metrics and recent non-Strava pace, excluding coordinates, names and notes. Requests can incur charges. Missing credentials or errors leave local rules active. Simulation uses local cues only. This implementation calls the Responses API directly.
- For a separate HTTPS server use SPRING_PROFILES_ACTIVE=prod, MONGODB_URI, SPRING_MONGODB_DATABASE and JWT_SECRET (at least 32 random bytes). Use a dedicated database. Support websocket upgrades at /live/socket. Use a single app instance for the in-memory OAuth challenges and live connections. The supplied Compose setup is for local development. No public deployment is included.

## Field use and boundaries

- Use a foreground browser with precise location on HTTPS or localhost. Keep the display awake. Background recording, crash recovery and native mobile installation are not implemented. The active run is held in memory until saved.
- Import a GPX with track or route points and elevation. If missing, optional elevation lookup sends up to 100 coordinates to Open-Meteo. The separate weather action uses approximate coordinates. Elevation cues use the closest route point and a 300 m forward window. Sparse points, loops and crossings can reduce accuracy. The north-up trace is schematic and does not provide street directions. GPS fixes with accuracy worse than 35 m, implausible jumps and long gaps are filtered. A saved trace can be omitted at review time.
- During a signed-in GPS run, open the same account in another browser and choose Watch live to view elapsed time, distance and pause state. The relay uses WebSockets in one server process without Redis. No coordinates are sent over the relay. Goals are local to each browser.
- Before exposing this prototype publicly, test the database, OAuth callback, external services, websocket relay, access control and mobile GPS in a staging environment. Add account creation and provider rate limits, review data retention, and verify provider permissions.

## Checks

Run `node tests/prototype.cjs` with Node 20+ for the scripted browser-logic checks and `mvn test` with Maven dependencies and a test MongoDB available. The packaged build passed Java compilation, the three RunServiceTest methods via a direct Mockito runner and the scripted Node checks. The complete Spring context suite, browser rendering, Docker startup, real-device recording and external integrations remain unverified.
