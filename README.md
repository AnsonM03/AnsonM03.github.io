# Portfolio van Anson Mok — WPFW

Een persoonlijke portfoliosite met een React-frontend, een ASP.NET Core Web API en een SQL Server-database. Bezoekers kunnen projecten en blogberichten bekijken. Gebruikers kunnen een account aanmaken en inloggen. Editor en Admin kunnen projecten en blogberichten toevoegen, wijzigen en verwijderen.

Deze README beschrijft de React/API-versie en de containeropstelling voor opdracht 6. De eerdere HTML-pagina’s en hun CSS staan nog in de hoofdmap; de React-app staat in `frontend/`.

[GitHub-repository](https://github.com/AnsonM03/AnsonM03.github.io)

## Opdracht 6: starten met Docker Compose

1. Kopieer `.env.example` naar `.env` en kies een eigen sterk `MSSQL_SA_PASSWORD`. Gebruik geen dubbele aanhalingstekens in dit lokale wachtwoord, omdat het ook in de connectionstring wordt verwerkt. `.env` wordt genegeerd door Git.
2. Start Docker Desktop en voer vanuit de hoofdmap uit:

```bash
cp .env.example .env
# Bewerk .env vóór het starten.
docker compose up --build -d
docker compose ps -a
```

Open [http://localhost:8080](http://localhost:8080). De frontend biedt de React-productiebuild aan met Nginx en proxyt `/api` naar de API-container. SQL Server krijgt een benoemd volume `portfolio_portfolio-db`. De eenmalige service `migrate` wacht op de database, past bestaande EF Core-migraties toe en seedt rollen. Daarna start de API. Bij succes staat `migrate` op Exited (0); frontend, api en db blijven draaien. De database en API hebben geen gepubliceerde hostpoorten.

SQL Server draait op `linux/amd64`; op Apple Silicon vereist dit emulatie in Docker Desktop. Als dit op jouw computer niet werkt, gebruik een ondersteunde x64-omgeving. De gewone lokale startmethode hieronder blijft beschikbaar.

### Testrollen in Compose

Registreer eerst de drie accounts uit het hoofdstuk Testrollen. Voer daarna uit:

```bash
docker compose cp backend/setup-test-roles.sql db:/tmp/setup-test-roles.sql
docker compose exec db /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -C -b -d PortfolioLocal -i /tmp/setup-test-roles.sql
```

Vul bij de prompt het databasewachtwoord uit `.env` in. Log na het toekennen van rollen opnieuw in.

### Gegevensbehoud aantonen

Maak als Editor een herkenbaar project of blogbericht aan en bewaar een screenshot met het id en de detail-URL. Voer uit:

```bash
docker compose down
docker compose up --build -d
docker compose ps
```

Open dezelfde detail-URL en maak opnieuw een screenshot. `down` behoudt het benoemde volume. Gebruik voor deze controle geen `down -v`, want dat verwijdert de databasegegevens. Een gewijzigd databasewachtwoord in `.env` verandert het wachtwoord van een bestaande database in het volume niet automatisch.

### Publiceren en inleveren

Volg [docs/AZURE_STAPPEN.md](docs/AZURE_STAPPEN.md) voor de Azure-resources, secrets, migraties en GitHub-instellingen. De workflow in `.github/workflows/publish.yml` controleert backendtests, frontendtests en productiebuild vóór het bouwen, publiceren en uitrollen van de twee images. Images krijgen de commit-SHA als tag. Pull requests voeren alleen controles uit.

Gebruik [docs/OPDRACHT_6_BEWIJS.md](docs/OPDRACHT_6_BEWIJS.md) voor het scenario-overzicht, architectuur en de bewijsstukken. Azure-publicaties, screenshots, eigen feedback en bestede uren moeten nog werkelijk worden uitgevoerd en ingevuld.

## Technieken

| Onderdeel | Techniek |
| --- | --- |
| Frontend | React, JavaScript en Vite |
| Navigatie | React Router |
| API-aanroepen | Fetch API, in aparte JavaScript-bestanden |
| Backend | ASP.NET Core Web API, .NET 10 |
| Databasekoppeling | Entity Framework Core met de SQL Server-provider |
| Database | SQL Server 2022, lokaal in Docker |
| Accounts en rollen | ASP.NET Core Identity met cookies |
| Frontendtests | Ingebouwde Node.js-testrunner met nagebootste HTTP-antwoorden |
| Backendtests | xUnit, WebApplicationFactory en een tijdelijke SQLite-database |

## Benodigdheden

- Git.
- .NET 10 SDK.
- Node.js 24 LTS met npm.
- Docker Desktop voor de beschreven lokale SQL Server-opstelling.

De terminalvoorbeelden gebruiken **macOS met zsh**. Voor Windows wijkt vooral het invoeren van wachtwoorden en instellen van omgevingsvariabelen af. De app kan ook verbinden met een andere beschikbare SQL Server als de connectionstring wordt aangepast.

Op Apple Silicon gebruikt de beschreven SQL Server-container `linux/amd64`-emulatie. Deze combinatie is niet officieel getest of ondersteund door Microsoft. Zie de [SQL Server Docker-handleiding](https://learn.microsoft.com/en-us/sql/linux/quickstart-install-connect-docker?view=sql-server-ver17).

## 1. Repository ophalen

```bash
git clone https://github.com/AnsonM03/AnsonM03.github.io.git
cd AnsonM03.github.io
```

Wie de repository al heeft, kan de volgende stappen vanuit de bestaande projectmap uitvoeren.

## 2. Lokale SQL Server beschikbaar maken

Start Docker Desktop. Als de container al bestaat, start deze met:

```bash
docker start portfolio-sql
```

### Eerste installatie van de container

Voer eerst dit commando uit en typ een eigen sterk databasewachtwoord. Druk daarna op Enter. De invoer blijft onzichtbaar.

```bash
read -s "PORTFOLIO_SQL_PASSWORD?Kies je lokale SQL-wachtwoord: "
```

Voer vervolgens in dezelfde terminal uit:

```bash
docker run \
  --name portfolio-sql \
  --platform linux/amd64 \
  -e ACCEPT_EULA=Y \
  -e MSSQL_PID=Developer \
  -e "MSSQL_SA_PASSWORD=$PORTFOLIO_SQL_PASSWORD" \
  -p 127.0.0.1:1433:1433 \
  -v portfolio-sql-data:/var/opt/mssql \
  -d mcr.microsoft.com/mssql/server:2022-latest
```

Op een Intel/AMD-computer is `--platform linux/amd64` ook passend. Het volume `portfolio-sql-data` bewaart de databasebestanden buiten de container. Een verwijderd volume betekent verlies van die lokale gegevens; het volume is geen vervanging voor een back-up.

Controleer de status:

```bash
docker ps --filter name=portfolio-sql
docker logs --tail 40 portfolio-sql
```

Wacht tot de logs melden dat SQL Server klaar is voor clientverbindingen. Voor later gebruik kan de container worden gestopt en opnieuw gestart met `docker stop portfolio-sql` en `docker start portfolio-sql`.

## 3. Backend instellen en database aanmaken

Ga vanuit de hoofdmap naar het API-project:

```bash
cd backend/Portfolio.Api
dotnet restore
dotnet tool restore --tool-manifest dotnet-tools.json
dotnet ef --version
```

Het bestaande toolmanifest bevat de EF Core CLI. De projectconfiguratie bevat ook al een `UserSecretsId`.

### Connectionstring instellen

Stel voor de migratiecommando’s de ontwikkelomgeving in:

```bash
export ASPNETCORE_ENVIRONMENT=Development
```

Voer het databasewachtwoord uit stap 2 opnieuw in:

```bash
read -s "PORTFOLIO_SQL_PASSWORD?Voer je lokale SQL-wachtwoord in: "
```

Sla daarna de connectionstring op. De extra variabele verwerkt eventuele dubbele aanhalingstekens in het wachtwoord:

```bash
PORTFOLIO_SQL_ESCAPED_PASSWORD="${PORTFOLIO_SQL_PASSWORD//\"/\"\"}"

dotnet user-secrets set "ConnectionStrings:PortfolioDatabase" \
  "Server=localhost,1433;Database=PortfolioLocal;User Id=sa;Password=\"$PORTFOLIO_SQL_ESCAPED_PASSWORD\";Encrypt=True;TrustServerCertificate=True;"

unset PORTFOLIO_SQL_PASSWORD PORTFOLIO_SQL_ESCAPED_PASSWORD
```

De API leest `ConnectionStrings:PortfolioDatabase`. In Development heeft User Secrets voorrang op de instellingenbestanden. Hierdoor kan de lokale verbinding een eerdere Azure-configuratie vervangen zonder een wachtwoord in de repository te zetten. User Secrets bewaart waarden buiten het project, maar versleutelt ze niet; het is bedoeld voor lokale ontwikkeling. Zie [Microsoft Learn: User Secrets](https://learn.microsoft.com/en-us/aspnet/core/security/app-secrets?view=aspnetcore-10.0).

`TrustServerCertificate=True` is hier voor het certificaat van de lokale testdatabase. Het account `sa` is het databaseaccount en staat los van de accounts waarmee bezoekers op de website inloggen.

### Tabellen aanmaken

```bash
dotnet ef database update
```

EF Core maakt `PortfolioLocal` aan als die database nog niet bestaat en past de bestaande migraties toe:

- `InitialCreate`: projecten en blogberichten.
- `AddIdentity`: gebruikers, rollen en de bijbehorende Identity-tabellen.

Je hoeft voor een nieuwe lokale database geen nieuwe migratie te maken. De gegevens uit een eerdere database worden hiermee niet teruggezet.

## 4. API starten

Voer vanuit `backend/Portfolio.Api` uit:

```bash
dotnet run --launch-profile http
```

Het profiel `http` in `Properties/launchSettings.json` gebruikt poort **5080** en de omgeving **Development**. Bij het starten maakt `RoleSeeder` ontbrekende rollen aan: `Gast`, `Editor` en `Admin`.

Laat deze terminal openstaan.

| Onderdeel | Adres |
| --- | --- |
| Swagger | [http://localhost:5080/swagger](http://localhost:5080/swagger) |
| Projecten-API | [http://localhost:5080/api/projects](http://localhost:5080/api/projects) |
| Blog-API | [http://localhost:5080/api/blogposts](http://localhost:5080/api/blogposts) |

De API heeft geen homepage op `/`. Een 404 op alleen `http://localhost:5080` betekent daarom niet dat de API niet werkt.

## 5. React starten

Open een **tweede terminal in de hoofdmap van de repository**:

```bash
cd frontend
npm ci
npm run dev
```

Open de URL uit de terminal, normaal [http://localhost:5173](http://localhost:5173). Als die poort bezet is, kan Vite een andere poort kiezen.

### Hoe werkt de lokale koppeling?

React gebruikt relatieve adressen zoals `/api/projects`. De Vite-proxy in `frontend/vite.config.js` stuurt aanvragen die met `/api` beginnen door naar `http://localhost:5080`.

Voor de browser komen de pagina en de API-aanvragen daardoor van dezelfde origin. De auth-aanroepen en schrijfacties gebruiken `credentials: "same-origin"`, zodat de browser de bestaande Identity-cookie meestuurt. Zie [Vite: server.proxy](https://vite.dev/config/server-options#server-proxy).

De ontwikkelproxy geldt bij `npm run dev`. Voor een productieversie moet de webserver of hostingomgeving zelf de API-routering verzorgen.

## 6. Gebruikers en testrollen

Er worden automatisch **rollen** aangemaakt, geen accounts. Registreer accounts via `/registreren` in React of via `POST /api/auth/register` in Swagger. Kies voor ieder account een eigen wachtwoord. De huidige Identity-instellingen vereisen minimaal zes tekens, met een hoofdletter, kleine letter, cijfer en speciaal teken.

Een nieuw account krijgt altijd `Gast`. De bezoeker kan bij publieke registratie geen hogere rol kiezen.

| Rol | Projecten en blog bekijken | Toevoegen, wijzigen en verwijderen |
| --- | --- | --- |
| Niet ingelogd | Ja | Nee; de API geeft 401 |
| Gast | Ja | Nee; de API geeft 403 |
| Editor | Ja | Ja |
| Admin | Ja | Ja |

Admin hoeft geen Editor-rol te hebben. De policy `ManageContent` staat **Editor of Admin** toe.

### Aparte testaccounts klaarzetten

Registreer voor de controle drie nieuwe accounts met deze adressen:

| E-mailadres | Beoogde rollen na inrichting |
| --- | --- |
| `guest@portfolio.test` | Gast |
| `editor@portfolio.test` | Gast en Editor |
| `admin@portfolio.test` | Gast en Admin |

Log eerst uit voordat je via React een volgend account registreert. Er is in deze opstelling geen e-mailbevestiging nodig.

Het meegeleverde script [backend/setup-test-roles.sql](backend/setup-test-roles.sql) geeft de laatste twee accounts de juiste beheerrol. Het script maakt geen accounts aan en bevat geen wachtwoorden. Voer het uit **nadat de API is gestart en de accounts zijn geregistreerd**.

Open daarvoor een derde terminal in de hoofdmap:

```bash
docker cp backend/setup-test-roles.sql portfolio-sql:/tmp/setup-test-roles.sql

docker exec -it portfolio-sql /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -C -b -d PortfolioLocal \
  -i /tmp/setup-test-roles.sql
```

Vul bij de wachtwoordvraag het **databasewachtwoord** in. `-C` vertrouwt het lokale databasecertificaat. Het script controleert of accounts en rollen bestaan, voorkomt dubbele rolkoppelingen en toont daarna de rollen.

Log na een rolwijziging uit en opnieuw in. De nieuwe login maakt een cookie met de actuele rollen. Gebruik bij de Admin-controle een account zonder Editor-rol, zodat duidelijk is dat Admin zelfstandig toegang heeft.

## Pagina’s en gebruik

| React-route | Functie |
| --- | --- |
| `/` | Homepage |
| `/projecten` | Projectenoverzicht |
| `/projecten/:id` | Projectdetail |
| `/projecten/nieuw` | Project toevoegen; Editor/Admin |
| `/projecten/:id/wijzigen` | Project wijzigen; Editor/Admin |
| `/blog` | Blogoverzicht |
| `/blog/:id` | Blogdetail |
| `/blog/nieuw` | Blogbericht toevoegen; Editor/Admin |
| `/blog/:id/wijzigen` | Blogbericht wijzigen; Editor/Admin |
| `/registreren` | Registratie als Gast |
| `/login` | Inloggen |

Onbekende React-routes tonen een pagina-niet-gevondenmelding. Een onbekend project- of blog-id krijgt een aparte melding. Overzichten verwerken laden, lege lijsten en fouten.

Na inloggen verschijnen het e-mailadres, de rollen en een uitlogknop in de navigatie. Na verversen vraagt `AuthProvider` opnieuw `/api/auth/me` op. React bewaart geen inlogwachtwoord of authenticatietoken in `localStorage` of `sessionStorage`.

Editor en Admin kunnen vanuit het overzicht nieuwe inhoud toevoegen. Op detailpagina’s staan Wijzigen en Verwijderen. Wijzigen vult de bestaande gegevens in. Verwijderen vraagt eerst bevestiging; annuleren verstuurt geen DELETE. Na succes verschijnt feedback en wordt het resultaat opnieuw uit de API opgehaald wanneer de detail- of overzichtspagina wordt geopend.

Bloginhoud wordt als gewone tekst weergegeven, met behoud van alinea’s. Een blogbericht is na opslaan direct zichtbaar; de publicatiedatum is de datum bij het bericht en stelt publicatie niet uit.

## API-routes

### Projecten en blogberichten

| Methode | Projecten | Blogberichten | Toegang en resultaat |
| --- | --- | --- | --- |
| GET | `/api/projects` | `/api/blogposts` | Publiek; 200 met een lijst |
| GET | `/api/projects/{id}` | `/api/blogposts/{id}` | Publiek; 200 of 404 |
| POST | `/api/projects` | `/api/blogposts` | Editor/Admin; 201 met het opgeslagen object |
| PUT | `/api/projects/{id}` | `/api/blogposts/{id}` | Editor/Admin; 204 of 404 |
| DELETE | `/api/projects/{id}` | `/api/blogposts/{id}` | Editor/Admin; 204 of 404 |

De API controleert invoer via DTO’s. Ongeldige invoer geeft 400. Een geweigerde schrijfactie geeft 401 zonder aanmelding of 403 met onvoldoende rechten. React toont hiervoor verschillende meldingen. Bij een onduidelijke netwerkuitkomst worden schrijfacties niet automatisch herhaald; de gebruiker wordt gevraagd eerst het overzicht te controleren.

### Accounts

| Methode en route | Functie |
| --- | --- |
| `POST /api/auth/register` | Account aanmaken met de rol Gast |
| `POST /api/auth/login` | Inloggen en een Identity-cookie ontvangen |
| `GET /api/auth/me` | Ingelogde gebruiker en cookie-rollen opvragen; 401 zonder geldige sessie |
| `POST /api/auth/logout` | Uitloggen; 204 bij succes |

## Architectuur en gegevensstroom

```mermaid
flowchart LR
    R[React-component] -->|fetch naar /api| V[Vite-proxy]
    V --> A[ASP.NET Core API]
    A --> I[Identity en rolcontrole]
    A --> S[ProjectService of BlogpostService]
    S --> E[Entity Framework Core]
    E --> D[(SQL Server)]
```

**Voorbeeld GET:** `ProjectDetailPage` leest het id uit de URL en roept `getProjectById()` aan. Via de proxy komt het verzoek bij `ProjectsController.GetById`. De service haalt het project met EF Core uit SQL Server en zet het om naar een DTO. React verwerkt het JSON-antwoord en toont titel, beschrijving, categorie, datum en GitHub-link.

**Voorbeeld POST:** het projectformulier valideert de vijf velden en roept `createProject()` aan. De browser stuurt de cookie mee. `UseAuthentication()` herkent de gebruiker; `UseAuthorization()` controleert de policy `ManageContent`. Alleen Editor of Admin mag verder. Na DTO-validatie slaat `ProjectService.CreateAsync()` het project op via `SaveChangesAsync()`. De API geeft 201 met het id terug, waarna React een bevestiging en detail-link toont. Blogberichten volgen dezelfde opbouw.

Bij een ander detail-id krijgt het detailcomponent een nieuwe `key`. De vorige GET-aanvraag wordt met `AbortController` afgebroken. Alleen antwoorden van een nog actieve aanvraag mogen de schermtoestand bijwerken.

## Projectstructuur

```text
frontend/
  src/
    api/           Fetch-functies voor accounts, projecten en blogberichten
    auth/          AuthContext, useAuth en AuthProvider
    components/    Navigatie, gedeelde rolcontrole, formulieren en beheeracties
    forms/         Validatie en omzetting van formulierwaarden
    pages/         Overzichten, details, account- en beheerpagina’s
  tests/           JavaScript-tests
backend/
  Portfolio.Api/
    Controllers/   HTTP-routes en antwoorden
    Dtos/          Invoer- en antwoordmodellen
    Data/          DbContext en RoleSeeder
    Models/        Database-entiteiten
    services/      Ophalen en opslaan van projecten en blogberichten
    Migrations/    Databasewijzigingen
  Portfolio.Api.Tests/
  setup-test-roles.sql
```

## Tests en build

### Frontend

Voer vanuit de hoofdmap in een aparte terminal uit:

```bash
cd frontend
npm run build
node --test tests/*.test.js
npm run lint
```

`npm run build` bouwt de productieversie in `frontend/dist`. De JavaScript-tests controleren onder andere formulierwaarden, kalenderdatums, API-antwoorden en foutstatussen. De huidige suite bevat 69 tests met nagebootste HTTP-antwoorden; daarmee wordt niet de echte SQL Server getest.

### Backend

Voer vanuit de hoofdmap uit:

```bash
cd backend
dotnet test Portfolio.slnx
```

De backendtests gebruiken de echte Identity- en controllerlogica via `WebApplicationFactory`. `PortfolioApiFactory` vervangt SQL Server door een tijdelijke SQLite-database en seedt daarin de rollen. Hiervoor is geen draaiende Docker-database nodig.

Voor een testresultaatbestand:

```bash
dotnet test Portfolio.slnx --logger "trx;LogFileName=opdracht5.trx" --results-directory TestResults
```

Bewaar voor de inlevering ook de actuele uitvoer van de frontend-build en backendtests. Een ouder testrapport is geen bewijs dat de nieuwste code opnieuw is getest.

### Controle via de browser

1. Bekijk beide overzichten en details; controleer ook een onbekende route en een onbekend id.
2. Registreer als Gast, log in, ververs en log uit.
3. Controleer dat Gast geen beheeracties ziet en dat een directe beheer-URL Geen toegang toont.
4. Test POST, PUT en DELETE voor een tijdelijk project en blogbericht als Editor en als Admin. Ververs na iedere actie. Controleer ook annuleren bij verwijderen.
5. Test lege velden, ongeldige invoer, een lege lijst en een tijdelijk onbereikbare API.
6. Wissel snel tussen twee detail-id’s: de uiteindelijke URL en getoonde inhoud moeten overeenkomen.
7. Controleer labels, zichtbare toetsenbordfocus en de bediening met Tab, Shift+Tab en Enter.

Voor het bewijs van **401 en 403**: gebruik in Swagger een beveiligde POST-route met `{}` als body. Uitgelogd moet deze 401 geven; ingelogd als Gast 403. De autorisatie wordt vóór de DTO-validatie uitgevoerd. Met lege invoer wordt ook bij een per ongeluk gebruikt beheeraccount geen geldig project of blogbericht aangemaakt.

In DevTools kun je bij Network één GET-verzoek aanwijzen, het JSON-antwoord bekijken en dit vergelijken met de velden die de React-component toont.

## Cookies en CSRF

Alle schrijvende controlleracties valideren een antiforgery-token. React haalt vóór iedere POST, PUT of DELETE via `/api/auth/csrf` een actueel token op en stuurt het mee in `X-CSRF-TOKEN`. Ook registratie, login en logout gebruiken dit patroon. Een ontbrekend of ongeldig token geeft 400; zonder aanmelding en zonder voldoende rol blijven beveiligde routes respectievelijk 401 en 403 geven. Handmatige API-clients moeten eerst het token ophalen, de cookie bewaren en de header meesturen.

De Identity-cookie is HttpOnly en SameSite=Lax. In Production zijn zowel de authenticatiecookie als de CSRF-cookie Secure. De frontendproxy biedt pagina's en `/api` onder dezelfde origin aan. In Azure staat `PUBLIC_SCHEME=https` op de frontend en `Proxy__Enabled=true` op de intern bereikbare API. De proxy overschrijft `X-Forwarded-Proto`; stel deze optie alleen in achter deze afgeschermde proxy. Zie [Microsoft Learn over antiforgery](https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery?view=aspnetcore-10.0).

## Veelvoorkomende problemen

| Probleem | Controle |
| --- | --- |
| Connectionstring ontbreekt | Stel `ConnectionStrings:PortfolioDatabase` in bij het API-project en gebruik Development. |
| SQL Server is niet bereikbaar | Controleer Docker, containerstatus, poort 1433 en het lokale databasewachtwoord. |
| Migratie gebruikt de oude Azure-verbinding | Controleer de Development-omgeving en lokale User Secrets. |
| 404 op de API-hoofdpagina | Open `/swagger` of `/api/projects` in plaats van alleen poort 5080. |
| Swagger ontbreekt | Start met het `http`-profiel; Swagger staat alleen aan in Development. |
| 401 bij opslaan | Log opnieuw in met het websiteaccount. |
| 403 bij opslaan | Controleer Editor/Admin en log na rolwijzigingen opnieuw in. |
| Vite vindt een bestand niet | Controleer of alle bestanden zijn toegevoegd en de hoofdletters in imports exact overeenkomen. |
| Frontend draait op een andere poort | Gebruik het adres dat `npm run dev` afdrukt. |

## Bronnen en AI-gebruik

Technische bronnen zijn bij de relevante onderdelen gelinkt. Aanvullende documentatie:

- [React Learn](https://react.dev/learn)
- [React Router: URL Values](https://reactrouter.com/start/declarative/url-values)
- [MDN: Using Fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)

Bij de uitwerking is ChatGPT/Codex gebruikt voor uitleg, structuur, codevoorbeelden en voorbereide codebestanden, ook voor deze README. Voor controle zijn frontend-builds, JavaScript-tests en lokale browserchecks gebruikt. De eigen aanpassingen, feedbackverwerking en werkelijk bestede uren per leeruitkomst worden apart verantwoord in Boulder.

De opdracht noemt AIAS-niveau 2. De gebruikte hulp omvat ook gegenereerde code en moet daarom volledig worden gerapporteerd en met de docent worden afgestemd; alleen “AI voor planning” beschrijft dit gebruik niet volledig.
