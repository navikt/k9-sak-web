/* eslint-disable no-console */
import type { Meta, StoryObj } from '@storybook/react-vite';
import { HttpResponse, http } from 'msw';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { handlers } from '../../mock/api-mock';
import { mockUrlPrepend } from '../../mock/constants';
import mockedTilsyn from '../../mock/mocked-data/mockedTilsyn';
import Vurderingsresultat from '../types/Vurderingsresultat';
import EtablertTilsynContainer from './EtablertTilsynContainer';

const meta = {
  title: 'fakta/fakta-etablert-tilsyn',
  component: EtablertTilsynContainer,
  args: {
    data: {
      readOnly: false,
      endpoints: {
        tilsyn: `${mockUrlPrepend}/mock/tilsyn`,
        sykdom: `${mockUrlPrepend}/mock/sykdom`,
        sykdomInnleggelse: `${mockUrlPrepend}/mock/sykdomInnleggelse`,
      },
      lagreBeredskapvurdering: fn(),
      lagreNattevåkvurdering: fn(),
      harUløstAksjonspunktForBeredskap: true,
      harUløstAksjonspunktForNattevåk: true,
      harLøstAksjonspunktForBeredskap: false,
      harLøstAksjonspunktForNattevåk: false,
      kanRedigereBeredskap: true,
      kanRedigereNattevåk: true,
    },
  },
  parameters: {
    test: {
      dangerouslyIgnoreUnhandledErrors: true,
    },
  },
} satisfies Meta<typeof EtablertTilsynContainer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EtablertTilsyn: Story = {
  parameters: {
    msw: {
      handlers,
    },
  },
  play: async ({ canvas, step, args }) => {
    await step('skal ha skjema for håndtering av beredskap', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Beredskap' }));
      await waitFor(async () => {
        await expect(canvas.getByText('Vurdering av beredskap')).toBeInTheDocument();
      });
      await userEvent.type(
        canvas.getByRole('textbox', {
          name: 'Gjør en vurdering av om det er behov for beredskap etter § 9-11, tredje ledd.',
        }),
        'test',
      );
      await expect(canvas.queryByLabelText('Fra')).not.toBeInTheDocument();
      await expect(canvas.queryByLabelText('Til')).not.toBeInTheDocument();
      await userEvent.click(canvas.getByText('Ja, i deler av perioden'));
      await expect(canvas.getByLabelText('Fra')).toBeInTheDocument();
      await expect(canvas.getByLabelText('Til')).toBeInTheDocument();
      const submitButton = canvas.getByText('Bekreft og fortsett');
      const form = submitButton.closest('form');
      await fireEvent.submit(form!);
      await waitFor(() =>
        expect(args.data.lagreBeredskapvurdering).toHaveBeenCalledWith({
          periode: { fom: '2021-07-11', tom: '2021-07-12' },
          vurderinger: [
            {
              begrunnelse: 'test',
              kilde: '',
              periode: {
                fom: '2021-07-11',
                tom: '2021-07-12',
              },
              resultat: 'OPPFYLT',
            },
          ],
        }),
      );
    });

    await step('skal ha skjema for håndtering av nattevåk', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Nattevåk' }));
      await waitFor(async () => {
        await expect(canvas.getByText('Vurdering av nattevåk')).toBeInTheDocument();
      });
      await userEvent.type(
        canvas.getByRole('textbox', {
          name: 'Gjør en vurdering av om det er behov for nattevåk etter § 9-11, tredje ledd.',
        }),
        'test',
      );
      await expect(canvas.queryByLabelText('Fra')).not.toBeInTheDocument();
      await expect(canvas.queryByLabelText('Til')).not.toBeInTheDocument();
      await userEvent.click(canvas.getByText('Ja, i deler av perioden'));
      await expect(canvas.getByLabelText('Fra')).toBeInTheDocument();
      await expect(canvas.getByLabelText('Til')).toBeInTheDocument();
      const submitButton = canvas.getByText('Bekreft og fortsett');
      const form = submitButton.closest('form');
      await fireEvent.submit(form!);
      await waitFor(() =>
        expect(args.data.lagreNattevåkvurdering).toHaveBeenCalledWith({
          periode: { fom: '2021-07-11', tom: '2021-07-12' },
          vurderinger: [
            {
              begrunnelse: 'test',
              kilde: '',
              periode: {
                fom: '2021-07-11',
                tom: '2021-07-12',
              },
              resultat: 'OPPFYLT',
            },
          ],
        }),
      );
    });
  },
};

EtablertTilsyn.parameters = {
  msw: {
    handlers,
  },
};

const markerUvurdertePerioderSomIkkeRelevante = (vurderinger: typeof mockedTilsyn.nattevåk.vurderinger) =>
  vurderinger.map(vurdering => ({
    ...vurdering,
    ikkeRelevant: vurdering.resultat === Vurderingsresultat.IKKE_VURDERT,
  }));

export const IkkeRelevantePerioder: Story = {
  name: 'Ikke relevante perioder',
  parameters: {
    msw: {
      handlers: [
        http.get(`${mockUrlPrepend}/mock/tilsyn`, () =>
          HttpResponse.json({
            ...mockedTilsyn,
            beredskap: {
              ...mockedTilsyn.beredskap,
              vurderinger: markerUvurdertePerioderSomIkkeRelevante(mockedTilsyn.beredskap.vurderinger),
            },
            nattevåk: {
              ...mockedTilsyn.nattevåk,
              vurderinger: markerUvurdertePerioderSomIkkeRelevante(mockedTilsyn.nattevåk.vurderinger),
            },
          }),
        ),
        ...handlers,
      ],
    },
  },
  play: async ({ canvas, step, args }) => {
    const faner = [
      { navn: 'Beredskap', lagre: args.data.lagreBeredskapvurdering },
      { navn: 'Nattevåk', lagre: args.data.lagreNattevåkvurdering },
    ];
    for (const { navn, lagre } of faner) {
      await step(`${navn}: ikke relevant periode vises med infoikon og trenger ikke vurdering`, async () => {
        await userEvent.click(canvas.getByRole('tab', { name: navn }));
        const panel = within(await canvas.findByRole('tabpanel', { name: navn }));
        await expect(panel.getByRole('button', { name: /Vilkåret er oppfylt.*11\.05\.2021/ })).toBeInTheDocument();

        await userEvent.click(panel.getByRole('button', { name: /Trenger ikke vurdering.*11\.07\.2021/ }));
        await expect(
          panel.getByText('Perioden er ikke vurdert fordi den er avslått på grunn av andre vilkår.'),
        ).toBeVisible();
        await expect(panel.queryByRole('textbox')).not.toBeInTheDocument();
      });

      await step(`${navn}: Fortsett sender ikke perioder som ikke er relevante`, async () => {
        const panel = within(canvas.getByRole('tabpanel', { name: navn }));
        await userEvent.click(panel.getByRole('button', { name: 'Fortsett' }));
        await expect(lagre).toHaveBeenCalledTimes(1);
        await expect(lagre).toHaveBeenCalledWith({
          vurderinger: [
            expect.objectContaining({ resultat: Vurderingsresultat.IKKE_OPPFYLT }),
            expect.objectContaining({ resultat: Vurderingsresultat.OPPFYLT }),
          ],
        });
      });
    }
  },
};

const lagDataForIkkeRelevantePerioder = (readOnly: boolean, harÅpentAksjonspunkt: boolean) => ({
  readOnly,
  endpoints: {
    tilsyn: `${mockUrlPrepend}/mock/tilsyn`,
    sykdom: `${mockUrlPrepend}/mock/sykdom`,
    sykdomInnleggelse: `${mockUrlPrepend}/mock/sykdomInnleggelse`,
  },
  lagreBeredskapvurdering: fn(),
  lagreNattevåkvurdering: fn(),
  harUløstAksjonspunktForBeredskap: harÅpentAksjonspunkt,
  harUløstAksjonspunktForNattevåk: harÅpentAksjonspunkt,
  harLøstAksjonspunktForBeredskap: !harÅpentAksjonspunkt,
  harLøstAksjonspunktForNattevåk: !harÅpentAksjonspunkt,
  kanRedigereBeredskap: !readOnly,
  kanRedigereNattevåk: !readOnly,
});

const forventIkkeRelevantPeriodeUtenSkjema = async (canvas: ReturnType<typeof within>, visFortsett: boolean) => {
  for (const navn of ['Beredskap', 'Nattevåk']) {
    await userEvent.click(canvas.getByRole('tab', { name: navn }));
    const panel = within(await canvas.findByRole('tabpanel', { name: navn }));
    await userEvent.click(panel.getByRole('button', { name: /Trenger ikke vurdering.*11\.07\.2021/ }));
    await expect(
      panel.getByText('Perioden er ikke vurdert fordi den er avslått på grunn av andre vilkår.'),
    ).toBeVisible();
    await expect(panel.queryByRole('textbox')).not.toBeInTheDocument();

    if (visFortsett) {
      await expect(panel.getByRole('button', { name: 'Fortsett' })).toBeInTheDocument();
    } else {
      await expect(panel.queryByRole('button', { name: 'Fortsett' })).not.toBeInTheDocument();
    }
  }
};

const ikkeRelevantePerioderHandlers = [
  http.get(`${mockUrlPrepend}/mock/tilsyn`, () =>
    HttpResponse.json({
      ...mockedTilsyn,
      beredskap: {
        ...mockedTilsyn.beredskap,
        vurderinger: markerUvurdertePerioderSomIkkeRelevante(mockedTilsyn.beredskap.vurderinger),
      },
      nattevåk: {
        ...mockedTilsyn.nattevåk,
        vurderinger: markerUvurdertePerioderSomIkkeRelevante(mockedTilsyn.nattevåk.vurderinger),
      },
    }),
  ),
  ...handlers,
];

export const IkkeRelevantePerioderÅpentReadOnly: Story = {
  args: {
    data: lagDataForIkkeRelevantePerioder(true, true),
  },
  parameters: {
    msw: {
      handlers: ikkeRelevantePerioderHandlers,
    },
  },
  play: async ({ canvasElement }) => {
    await forventIkkeRelevantPeriodeUtenSkjema(within(canvasElement), false);
  },
};

export const IkkeRelevantePerioderLøst: Story = {
  args: {
    data: lagDataForIkkeRelevantePerioder(false, false),
  },
  parameters: {
    msw: {
      handlers: ikkeRelevantePerioderHandlers,
    },
  },
  play: async ({ canvasElement }) => {
    await forventIkkeRelevantPeriodeUtenSkjema(within(canvasElement), false);
  },
};

export const IkkeRelevantePerioderLøstReadOnly: Story = {
  args: {
    data: lagDataForIkkeRelevantePerioder(true, false),
  },
  parameters: {
    msw: {
      handlers: ikkeRelevantePerioderHandlers,
    },
  },
  play: async ({ canvasElement }) => {
    await forventIkkeRelevantPeriodeUtenSkjema(within(canvasElement), false);
  },
};

export const UtenAksjonspunkter: Story = {
  args: {
    data: {
      readOnly: false,
      endpoints: {
        tilsyn: `${mockUrlPrepend}/mock/tilsyn`,
        sykdom: `${mockUrlPrepend}/mock/sykdom`,
        sykdomInnleggelse: `${mockUrlPrepend}/mock/sykdomInnleggelse`,
      },
      lagreBeredskapvurdering: fn(),
      lagreNattevåkvurdering: fn(),
      harUløstAksjonspunktForBeredskap: false,
      harUløstAksjonspunktForNattevåk: false,
      harLøstAksjonspunktForBeredskap: false,
      harLøstAksjonspunktForNattevåk: false,
      kanRedigereBeredskap: false,
      kanRedigereNattevåk: false,
    },
  },
  parameters: {
    msw: {
      handlers,
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('skal ikke vise submit-knapp for beredskap uten aksjonspunkt', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Beredskap' }));
      await waitFor(async () => {
        await expect(
          canvas.getByRole('textbox', {
            name: 'Gjør en vurdering av om det er behov for beredskap etter § 9-11, tredje ledd.',
          }),
        ).toBeDisabled();
      });
      await expect(canvas.queryByText('Bekreft og fortsett')).not.toBeInTheDocument();
    });

    await step('skal ikke vise submit-knapp for nattevåk uten aksjonspunkt', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Nattevåk' }));
      await waitFor(async () => {
        await expect(
          canvas.getByRole('textbox', {
            name: 'Gjør en vurdering av om det er behov for nattevåk etter § 9-11, tredje ledd.',
          }),
        ).toBeDisabled();
      });
      await expect(canvas.queryByText('Bekreft og fortsett')).not.toBeInTheDocument();
    });
  },
};

export const BareNattevåkAksjonspunkt: Story = {
  args: {
    data: {
      readOnly: false,
      endpoints: {
        tilsyn: `${mockUrlPrepend}/mock/tilsyn`,
        sykdom: `${mockUrlPrepend}/mock/sykdom`,
        sykdomInnleggelse: `${mockUrlPrepend}/mock/sykdomInnleggelse`,
      },
      lagreBeredskapvurdering: fn(),
      lagreNattevåkvurdering: fn(),
      harUløstAksjonspunktForBeredskap: false,
      harUløstAksjonspunktForNattevåk: true,
      harLøstAksjonspunktForBeredskap: false,
      harLøstAksjonspunktForNattevåk: false,
      kanRedigereBeredskap: false,
      kanRedigereNattevåk: true,
    },
  },
  parameters: {
    msw: {
      handlers,
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('skal ikke vise submit-knapp for beredskap uten aksjonspunkt', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Beredskap' }));
      await waitFor(async () => {
        await expect(
          canvas.getByRole('textbox', {
            name: 'Gjør en vurdering av om det er behov for beredskap etter § 9-11, tredje ledd.',
          }),
        ).toBeDisabled();
      });
      await expect(canvas.queryByText('Bekreft og fortsett')).not.toBeInTheDocument();
    });

    await step('skal vise submit-knapp for nattevåk med aksjonspunkt', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Nattevåk' }));
      await waitFor(async () => {
        await expect(
          canvas.getByRole('textbox', {
            name: 'Gjør en vurdering av om det er behov for nattevåk etter § 9-11, tredje ledd.',
          }),
        ).not.toBeDisabled();
      });
      await expect(canvas.getByText('Bekreft og fortsett')).toBeInTheDocument();
    });
  },
};

export const BareBeredskapAksjonspunkt: Story = {
  args: {
    data: {
      readOnly: false,
      endpoints: {
        tilsyn: `${mockUrlPrepend}/mock/tilsyn`,
        sykdom: `${mockUrlPrepend}/mock/sykdom`,
        sykdomInnleggelse: `${mockUrlPrepend}/mock/sykdomInnleggelse`,
      },
      lagreBeredskapvurdering: fn(),
      lagreNattevåkvurdering: fn(),
      harUløstAksjonspunktForBeredskap: true,
      harUløstAksjonspunktForNattevåk: false,
      harLøstAksjonspunktForBeredskap: false,
      harLøstAksjonspunktForNattevåk: false,
      kanRedigereBeredskap: true,
      kanRedigereNattevåk: false,
    },
  },
  parameters: {
    msw: {
      handlers,
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('skal vise submit-knapp for beredskap med aksjonspunkt', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Beredskap' }));
      await waitFor(async () => {
        await expect(
          canvas.getByRole('textbox', {
            name: 'Gjør en vurdering av om det er behov for beredskap etter § 9-11, tredje ledd.',
          }),
        ).not.toBeDisabled();
      });
      await expect(canvas.getByText('Bekreft og fortsett')).toBeInTheDocument();
    });

    await step('skal ikke vise submit-knapp for nattevåk uten aksjonspunkt', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Nattevåk' }));
      await waitFor(async () => {
        await expect(
          canvas.getByRole('textbox', {
            name: 'Gjør en vurdering av om det er behov for nattevåk etter § 9-11, tredje ledd.',
          }),
        ).toBeDisabled();
      });
      await expect(canvas.queryByText('Bekreft og fortsett')).not.toBeInTheDocument();
    });
  },
};

export const BeredskapFerdigVurdert: Story = {
  args: {
    data: {
      readOnly: false,
      endpoints: {
        tilsyn: `${mockUrlPrepend}/mock/tilsyn-ferdig-vurdert`,
        sykdom: `${mockUrlPrepend}/mock/sykdom`,
        sykdomInnleggelse: `${mockUrlPrepend}/mock/sykdomInnleggelse`,
      },
      lagreBeredskapvurdering: data => console.log('Lagrer beredskap:', data),
      lagreNattevåkvurdering: data => console.log('Lagrer nattevåk:', data),
      harUløstAksjonspunktForBeredskap: true,
      harUløstAksjonspunktForNattevåk: false,
      harLøstAksjonspunktForBeredskap: false,
      harLøstAksjonspunktForNattevåk: false,
      kanRedigereBeredskap: true,
      kanRedigereNattevåk: false,
    },
  },
  parameters: {
    msw: {
      handlers,
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('skal vise fortsett-knapp når beredskap er ferdig vurdert', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Beredskap' }));
      await waitFor(async () => {
        await expect(
          canvas.getByText('Behov for beredskap er ferdig vurdert og du kan gå videre i vurderingen.'),
        ).toBeInTheDocument();
      });
      await expect(canvas.getByRole('button', { name: 'Fortsett' })).toBeInTheDocument();
    });
  },
};

export const LøstAksjonspunktBeredskap: Story = {
  args: {
    data: {
      readOnly: false,
      endpoints: {
        tilsyn: `${mockUrlPrepend}/mock/tilsyn-ferdig-vurdert`,
        sykdom: `${mockUrlPrepend}/mock/sykdom`,
        sykdomInnleggelse: `${mockUrlPrepend}/mock/sykdomInnleggelse`,
      },
      lagreBeredskapvurdering: fn(),
      lagreNattevåkvurdering: fn(),
      harUløstAksjonspunktForBeredskap: false,
      harUløstAksjonspunktForNattevåk: false,
      harLøstAksjonspunktForBeredskap: true,
      harLøstAksjonspunktForNattevåk: false,
      kanRedigereBeredskap: true,
      kanRedigereNattevåk: false,
    },
  },
  parameters: {
    msw: {
      handlers,
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('skal starte på Etablert tilsyn-fanen (ikke beredskap) når aksjonspunkt er løst', async () => {
      await waitFor(async () => {
        await expect(canvas.getByRole('tab', { name: 'Etablert tilsyn' })).toHaveAttribute('aria-selected', 'true');
      });
    });

    await step('skal vise rediger-knapp for ferdig vurderte perioder', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Beredskap' }));
      await waitFor(async () => {
        await expect(canvas.getByText('Alle perioder')).toBeInTheDocument();
      });
      await userEvent.click(canvas.getAllByRole('button')[0]);
      await waitFor(async () => {
        await expect(canvas.getByText('Vurdering av beredskap')).toBeInTheDocument();
      });
      await expect(canvas.getByRole('button', { name: 'Rediger vurdering' })).toBeInTheDocument();
    });

    await step('skal ikke vise fortsett-knapp når aksjonspunkt er løst', async () => {
      await expect(canvas.queryByRole('button', { name: 'Fortsett' })).not.toBeInTheDocument();
    });
  },
};

export const LøstAksjonspunktNattevåk: Story = {
  args: {
    data: {
      readOnly: false,
      endpoints: {
        tilsyn: `${mockUrlPrepend}/mock/tilsyn-ferdig-vurdert`,
        sykdom: `${mockUrlPrepend}/mock/sykdom`,
        sykdomInnleggelse: `${mockUrlPrepend}/mock/sykdomInnleggelse`,
      },
      lagreBeredskapvurdering: fn(),
      lagreNattevåkvurdering: fn(),
      harUløstAksjonspunktForBeredskap: false,
      harUløstAksjonspunktForNattevåk: false,
      harLøstAksjonspunktForBeredskap: false,
      harLøstAksjonspunktForNattevåk: true,
      kanRedigereBeredskap: false,
      kanRedigereNattevåk: true,
    },
  },
  parameters: {
    msw: {
      handlers,
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('skal starte på Etablert tilsyn-fanen (ikke nattevåk) når aksjonspunkt er løst', async () => {
      await waitFor(async () => {
        await expect(canvas.getByRole('tab', { name: 'Etablert tilsyn' })).toHaveAttribute('aria-selected', 'true');
      });
    });

    await step('skal ikke vise varselikon på nattevåk-fane når aksjonspunkt er løst', async () => {
      const nattevåkTab = canvas.getByRole('tab', { name: 'Nattevåk' });
      void expect(nattevåkTab.querySelector('svg')).toBeNull();
    });
  },
};

export const VarseltrekantVedUløstAksjonspunkt: Story = {
  args: {
    data: {
      readOnly: false,
      endpoints: {
        tilsyn: `${mockUrlPrepend}/mock/tilsyn`,
        sykdom: `${mockUrlPrepend}/mock/sykdom`,
        sykdomInnleggelse: `${mockUrlPrepend}/mock/sykdomInnleggelse`,
      },
      lagreBeredskapvurdering: fn(),
      lagreNattevåkvurdering: fn(),
      harUløstAksjonspunktForBeredskap: true,
      harUløstAksjonspunktForNattevåk: true,
      harLøstAksjonspunktForBeredskap: false,
      harLøstAksjonspunktForNattevåk: false,
      kanRedigereBeredskap: true,
      kanRedigereNattevåk: true,
    },
  },
  parameters: {
    msw: {
      handlers,
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('skal vise varselikon på beredskap-fane ved uløst aksjonspunkt', async () => {
      await waitFor(async () => {
        const beredskapTab = canvas.getByRole('tab', { name: 'Beredskap' });
        await expect(beredskapTab.querySelector('svg')).toBeInTheDocument();
      });
    });

    await step('skal vise varselikon på nattevåk-fane ved uløst aksjonspunkt', async () => {
      const nattevåkTab = canvas.getByRole('tab', { name: 'Nattevåk' });
      await expect(nattevåkTab.querySelector('svg')).toBeInTheDocument();
    });

    await step('skal auto-velge beredskap-fane som default ved uløst aksjonspunkt', async () => {
      await expect(canvas.getByRole('tab', { name: 'Beredskap' })).toHaveAttribute('aria-selected', 'true');
    });
  },
};

export const IngenRedigeringUtenAksjonspunkt: Story = {
  args: {
    data: {
      readOnly: false,
      endpoints: {
        tilsyn: `${mockUrlPrepend}/mock/tilsyn-ferdig-vurdert`,
        sykdom: `${mockUrlPrepend}/mock/sykdom`,
        sykdomInnleggelse: `${mockUrlPrepend}/mock/sykdomInnleggelse`,
      },
      lagreBeredskapvurdering: fn(),
      lagreNattevåkvurdering: fn(),
      harUløstAksjonspunktForBeredskap: false,
      harUløstAksjonspunktForNattevåk: false,
      harLøstAksjonspunktForBeredskap: false,
      harLøstAksjonspunktForNattevåk: false,
      kanRedigereBeredskap: false,
      kanRedigereNattevåk: false,
    },
  },
  parameters: {
    msw: {
      handlers,
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('skal ikke vise rediger-knapp for beredskap uten aksjonspunkt', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Beredskap' }));
      await waitFor(async () => {
        await expect(canvas.getByText('Alle perioder')).toBeInTheDocument();
      });
      await userEvent.click(canvas.getAllByRole('button')[0]);
      await waitFor(async () => {
        await expect(canvas.getByText('Vurdering av beredskap')).toBeInTheDocument();
      });
      await expect(canvas.queryByRole('button', { name: 'Rediger vurdering' })).not.toBeInTheDocument();
    });

    await step('skal ikke vise fortsett-knapp for beredskap uten aksjonspunkt', async () => {
      await expect(canvas.queryByRole('button', { name: 'Fortsett' })).not.toBeInTheDocument();
    });
  },
};

const redigerbarUtenAksjonspunktData = {
  readOnly: false,
  endpoints: {
    tilsyn: `${mockUrlPrepend}/mock/tilsyn-ferdig-vurdert`,
    sykdom: `${mockUrlPrepend}/mock/sykdom`,
    sykdomInnleggelse: `${mockUrlPrepend}/mock/sykdomInnleggelse`,
  },
  lagreBeredskapvurdering: fn(),
  lagreNattevåkvurdering: fn(),
  harUløstAksjonspunktForBeredskap: false,
  harUløstAksjonspunktForNattevåk: false,
  harLøstAksjonspunktForBeredskap: false,
  harLøstAksjonspunktForNattevåk: false,
  kanRedigereBeredskap: true,
  kanRedigereNattevåk: true,
};

// Revurdering der ordinært aksjonspunkt ikke er utledet, men saksbehandler kan redigere med overstyringsaksjonspunkt
export const RedigerTidligereVurderingUtenAksjonspunkt: Story = {
  args: {
    data: redigerbarUtenAksjonspunktData,
  },
  parameters: {
    msw: {
      handlers,
    },
  },
  play: async ({ canvasElement, step, args }) => {
    const canvas = within(canvasElement);

    await step('skal ikke vise varselikon når ingen aksjonspunkt er åpne', async () => {
      await waitFor(async () => {
        await expect(canvas.getByRole('tab', { name: 'Etablert tilsyn' })).toHaveAttribute('aria-selected', 'true');
      });
      await expect(canvas.getByRole('tab', { name: 'Beredskap' }).querySelector('svg')).toBeNull();
      await expect(canvas.getByRole('tab', { name: 'Nattevåk' }).querySelector('svg')).toBeNull();
    });

    await step('skal kunne redigere tidligere vurdering av beredskap', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Beredskap' }));
      await waitFor(async () => {
        await expect(canvas.getByText('Alle perioder')).toBeInTheDocument();
      });
      await userEvent.click(canvas.getAllByRole('button')[0]);
      await userEvent.click(await canvas.findByRole('button', { name: 'Rediger vurdering' }));
      await userEvent.click(canvas.getByRole('radio', { name: 'Ja' }));
      await userEvent.click(canvas.getByRole('button', { name: 'Bekreft og fortsett' }));
      await waitFor(() =>
        expect(args.data.lagreBeredskapvurdering).toHaveBeenCalledWith({
          periode: { fom: '2021-06-11', tom: '2021-06-11' },
          vurderinger: [
            {
              begrunnelse: 'Beredskap er vurdert og ikke oppfylt',
              kilde: 'ANNEN_PART',
              periode: { fom: '2021-06-11', tom: '2021-06-11' },
              resultat: 'OPPFYLT',
            },
          ],
        }),
      );
    });

    await step('skal ikke vise fortsett-knapp uten åpent aksjonspunkt', async () => {
      await expect(canvas.queryByRole('button', { name: 'Fortsett' })).not.toBeInTheDocument();
    });

    await step('skal kunne redigere tidligere vurdering av nattevåk', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Nattevåk' }));
      await waitFor(async () => {
        await expect(canvas.getByText('Alle perioder')).toBeInTheDocument();
      });
      await userEvent.click(canvas.getAllByRole('button')[0]);
      await expect(await canvas.findByRole('button', { name: 'Rediger vurdering' })).toBeInTheDocument();
    });
  },
};

export const IngenRedigeringUtenAksjonspunktILesemodus: Story = {
  args: {
    data: {
      ...redigerbarUtenAksjonspunktData,
      readOnly: true,
    },
  },
  parameters: {
    msw: {
      handlers,
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);

    await step('skal ikke vise rediger-knapp i lesemodus', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Beredskap' }));
      await waitFor(async () => {
        await expect(canvas.getByText('Alle perioder')).toBeInTheDocument();
      });
      await userEvent.click(canvas.getAllByRole('button')[0]);
      await waitFor(async () => {
        await expect(canvas.getByText('Vurdering av beredskap')).toBeInTheDocument();
      });
      await expect(canvas.queryByRole('button', { name: 'Rediger vurdering' })).not.toBeInTheDocument();
    });
  },
};
