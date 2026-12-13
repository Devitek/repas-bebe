# Security policy

## Supported versions

Only the latest release receives security fixes. Update with
`docker compose pull && docker compose up -d`.

## Reporting a vulnerability

Please **do not open a public issue**. Report it privately through
[GitHub private vulnerability reporting](https://github.com/Devitek/repas-bebe/security/advisories/new).
Include the version, the steps to reproduce and the impact you expect. You will get an answer within
a week; once a fix is released, the advisory is published with credit to you, unless you prefer
otherwise.

## Scope

Repas Bébé has **no authentication by design**: anyone who can reach an instance can read and change
its data. Protecting access (home network, reverse proxy with a login) is the operator's job, so
"no login" is not a vulnerability. Problems in that model are welcome, for instance:

- a way to reach the database or the server beyond the app's own features;
- a request the server makes on someone's behalf to an address they choose;
- content from Open Food Facts or the shared corrections that runs as code in the browser;
- a weakness in the GitHub workflows (for example the one that turns correction issues into pull
  requests).

---

*Français* : ne signale pas une faille dans une issue publique, utilise le
[signalement privé de GitHub](https://github.com/Devitek/repas-bebe/security/advisories/new). L'absence
de connexion est un choix assumé : protéger l'accès revient à l'hébergeur.
