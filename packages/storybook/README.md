Retningslinjer:

- Default story skal være interaktiv (args/controls), men uten `play`.
- Opptil flere stories med `play` er fint for å teste ulik funksjonalitet. Disse kjøres med `yarn test-storybook`, se [testkommandoene](../../.github/skills/storybook/SKILL.md#running).
- Hvis det er et interaktivt form burde det testes om det går an å redigere og submitte.
- Validering kan samles i én eller flere stories som viser feilmeldinger og bruker `play` for å trigge dem.

Konvensjoner:

- For å mocke responser fra API bruker vi falske klienter som sendes inn til komponent

  ```
    export class FakeBehandlingVelgerBackendApi {
    async getBehandlingPerioderÅrsaker(): Promise<PerioderMedBehandlingsId> {
        return { perioderMedÅrsak: [], perioder: [], id: 1 };
        }
    }
  ```

- Unngå MSW for nye stories; bruk mock av klient

Språkpolicy:

- Domenespråk på norsk (f.eks. «Saksoversikt», «Send vedtak»).
- Tekniske begreper på engelsk (f.eks. endpoint, mock, fetch, feature toggle).

```

```
