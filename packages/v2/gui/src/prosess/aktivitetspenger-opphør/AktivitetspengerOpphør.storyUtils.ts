import { AksjonspunktStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/aksjonspunkt/AksjonspunktStatus.js';
import { BehandlingStatus } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/BehandlingStatus.js';
import { BehandlingÅrsakType } from '@k9-sak-web/backend/ungsak/kodeverk/behandling/BehandlingÅrsakType.js';
import { Avklaringtype } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Avklaringtype.js';
import { BostedsvilkårIkkeOppfyltÅrsak } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/BostedsvilkårIkkeOppfyltÅrsak.js';
import { Utfall } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/Utfall.js';
import { vilkarType } from '@k9-sak-web/backend/ungsak/kodeverk/vilkår/VilkårType.js';
import type { AksjonspunktDto } from '@k9-sak-web/backend/ungsak/kontrakt/aksjonspunkt/AksjonspunktDto.js';
import type { BehandlingDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingDto.js';
import type { BehandlingOperasjonerDto } from '@k9-sak-web/backend/ungsak/kontrakt/behandling/BehandlingOperasjonerDto.js';
import type { InnloggetAnsattUngV2Dto } from '@k9-sak-web/backend/ungsak/kontrakt/nav-ansatt/InnloggetAnsattUngV2Dto.js';
import type { TotrinnskontrollSkjermlenkeContextDto } from '@k9-sak-web/backend/ungsak/kontrakt/vedtak/TotrinnskontrollSkjermlenkeContextDto.js';
import type { VilkårMedPerioderDto } from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/VilkårMedPerioderDto.js';
import type {
  VilkårsavklaringerDto,
  VilkårsavklaringVurderingerDto,
} from '@k9-sak-web/backend/ungsak/kontrakt/vilkår/VilkårsavklaringerDto.js';
import { fn } from 'storybook/test';
import { fakeAktivitetspengerApi } from '../../storybook/mocks/FakeAktivitetspengerApi.js';
import type { AktivitetspengerApi } from '../aktivitetspenger-prosess/AktivitetspengerApi.js';

export const lagAksjonspunkt = (
  definisjon: AksjonspunktDto['definisjon'],
  status: AksjonspunktDto['status'] = AksjonspunktStatus.OPPRETTET,
): AksjonspunktDto => ({
  definisjon,
  status,
  kanLoses: status === AksjonspunktStatus.OPPRETTET,
  erAktivt: status === AksjonspunktStatus.OPPRETTET,
});

export const fakeBehandling = {
  uuid: 'fake-behandling-uuid',
  versjon: 1,
  status: BehandlingStatus.OPPRETTET,
  behandlingÅrsaker: [{ behandlingArsakType: BehandlingÅrsakType.ENDRET_BOSTED }],
} as BehandlingDto;

export const fakeInnloggetBruker = {
  aktivitetspengerDel1SaksbehandlerTilgang: {
    kanSaksbehandle: true,
    kanBeslutte: false,
  },
} satisfies InnloggetAnsattUngV2Dto;

export const fakeLovligeBehandlingsoperasjoner = {
  uuid: 'fake-behandling-uuid',
  behandlingTilGodkjenningVedNavKontor: false,
} satisfies BehandlingOperasjonerDto;

export const fakeBostedVilkår = {
  vilkarType: vilkarType.BOSTEDSVILKÅR,
  lovReferanse: 'TODO AKT lovreferanse',
  overstyrbar: true,
  perioder: [
    {
      vilkarStatus: Utfall.IKKE_VURDERT,
      merknad: '-',
      merknadParametere: {},
      periode: { fom: '2026-01-29', tom: '2027-01-28' },
      begrunnelse: '',
      fritekstVurderingBrev: '',
      vurderesIBehandlingen: true,
    },
  ],
} as unknown as VilkårMedPerioderDto;

export const fakeBostedVilkårMedHistoriskePerioder = {
  vilkarType: vilkarType.BOSTEDSVILKÅR,
  lovReferanse: 'TODO AKT lovreferanse',
  overstyrbar: true,
  perioder: [
    {
      vilkarStatus: Utfall.OPPFYLT,
      merknad: '-',
      merknadParametere: {},
      periode: { fom: '2025-01-01', tom: '2025-12-31' },
      begrunnelse: 'Historisk vurdering',
      fritekstVurderingBrev: '',
      vurderesIBehandlingen: false,
    },
    {
      vilkarStatus: Utfall.OPPFYLT,
      merknad: '-',
      merknadParametere: {},
      periode: { fom: '2026-01-01', tom: '2026-12-31' },
      begrunnelse: 'Vurdering i behandlingen',
      fritekstVurderingBrev: '',
      vurderesIBehandlingen: true,
    },
  ],
} satisfies VilkårMedPerioderDto;

const fakeBostedVilkårsavklaringer = {
  vilkårType: vilkarType.BOSTEDSVILKÅR,
  perioder: [{ periode: { fom: '2026-01-29', tom: '2027-01-28' }, utfall: Utfall.OPPFYLT }],
} satisfies VilkårsavklaringerDto;

export const lagFakeBostedVilkårsavklaringVurderinger = (
  ikkeOppfyltÅrsak: BostedsvilkårIkkeOppfyltÅrsak,
): VilkårsavklaringVurderingerDto => ({
  vilkårType: vilkarType.BOSTEDSVILKÅR,
  perioder: [
    {
      periode: { fom: '2026-01-29', tom: '2027-01-28' },
      utfall: Utfall.IKKE_VURDERT,
      vurderesIBehandlingen: true,
      avklaringOgVurdering: {
        avklaring: {
          avklaringtype: Avklaringtype.OPPHØR,
          foreslåttIBehandlingen: true,
          ikkeOppfyltÅrsak,
          kilde: 'BRUKER',
          periode: { fom: '2026-01-29', tom: '2027-01-28' },
          referanse: 'bosted-ref',
          skalSendeVarsel: false,
          vurdertAv: 'Z123456',
          vurdertTidspunkt: '2026-01-29T10:00:00',
        },
      },
    },
  ],
});

export const lagFakeBostedApi = (
  vilkårsavklaringVurderinger: VilkårsavklaringVurderingerDto = lagFakeBostedVilkårsavklaringVurderinger(
    BostedsvilkårIkkeOppfyltÅrsak.IKKE_BOSATTADRESSE_I_TRONDHEIM,
  ),
): AktivitetspengerApi =>
  Object.assign(Object.create(fakeAktivitetspengerApi), {
    bekreftAksjonspunkt: fn(),
    hentVilkårsavklaringer: async () => fakeBostedVilkårsavklaringer,
    hentVilkårsavklaringVurderinger: async () => vilkårsavklaringVurderinger,
  });

export const fakeBostedApi = lagFakeBostedApi();

export const fakeBostedApiMedHistoriskePerioder = lagFakeBostedApi({
  vilkårType: vilkarType.BOSTEDSVILKÅR,
  perioder: [
    { periode: { fom: '2025-01-01', tom: '2025-12-31' }, utfall: Utfall.OPPFYLT, vurderesIBehandlingen: false },
    { periode: { fom: '2026-01-01', tom: '2026-12-31' }, utfall: Utfall.IKKE_VURDERT, vurderesIBehandlingen: true },
  ],
});

export const fakeAndreLivsoppholdytelserVilkår = {
  vilkarType: vilkarType.ANDRE_LIVSOPPHOLDSYTELSER_VILKÅR,
  lovReferanse: 'TODO AKT lovreferanse',
  overstyrbar: true,
  perioder: [
    {
      vilkarStatus: Utfall.IKKE_VURDERT,
      merknad: '-',
      merknadParametere: {},
      periode: { fom: '2026-01-29', tom: '2027-01-28' },
      begrunnelse: '',
      fritekstVurderingBrev: '',
      vurderesIBehandlingen: true,
    },
  ],
} as unknown as VilkårMedPerioderDto;

export const fakeArgsBase = {
  innloggetBruker: fakeInnloggetBruker,
  api: fakeBostedApi,
  behandling: fakeBehandling,
  vilkår: [fakeBostedVilkår],
  totrinnskontrollSkjermlenkeContext: [] satisfies TotrinnskontrollSkjermlenkeContextDto[],
  lovligeBehandlingsoperasjoner: fakeLovligeBehandlingsoperasjoner,
};

export const findVarselRadiogroup = (canvas: { getByText: (matcher: RegExp) => HTMLElement }) => {
  const varsleGroup = canvas.getByText(/skal du sende varsel om opphør\?/i).closest('fieldset');
  if (!varsleGroup) {
    throw new Error('Fant ikke radiogruppen for "Skal du sende varsel om opphør?"');
  }
  return varsleGroup;
};
