/**
 * Who the app's data comes from, and what each provider asks in return. The backend returns no
 * provider list, so this is it. A new city needs a line here (`sources.test.ts` fails without one);
 * the licence is left out until someone has read it on the provider's own page.
 */

export interface Licence {
  name: string
  url: string
}

export interface Provider {
  name: string
  url: string
  /** The cities (`City.slug`) whose timetables it supplies. */
  cities: string[]
  licence?: Licence
  /** Wording the provider's terms ask for, shown as it gives it. */
  wording?: string
  /**
   * The terms ask for the date of the last update, which only the backend knows (it changes with
   * every timetable rebuild). The Data sources page asks for it per city and shows it under the
   * provider (`GET /cities/{city}/timetables`).
   */
  needsUpdateDate?: boolean
}

export const CC_BY_4: Licence = {
  name: 'CC BY 4.0',
  url: 'https://creativecommons.org/licenses/by/4.0/',
}
/** CKAN's own "cc-by": the dataset page names no version. */
export const CC_BY: Licence = {
  name: 'CC BY',
  url: 'https://creativecommons.org/licenses/by/4.0/',
}
export const CC_BY_3_IT: Licence = {
  name: 'CC BY 3.0 IT',
  url: 'https://creativecommons.org/licenses/by/3.0/it/',
}
export const OGL_3: Licence = {
  name: 'Open Government Licence v3.0',
  url: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
}
export const CC0: Licence = {
  name: 'CC0 1.0',
  url: 'https://creativecommons.org/publicdomain/zero/1.0/',
}
export const ODBL: Licence = {
  name: 'ODbL 1.0',
  url: 'https://opendatacommons.org/licenses/odbl/1-0/',
}

export const TIMETABLES: Provider[] = [
  {
    name: 'ZTM Poznań',
    url: 'https://www.ztm.poznan.pl/otwarte-dane/',
    cities: ['poznan'],
    needsUpdateDate: true,
  },
  {
    name: 'OpenData Wrocław',
    url: 'https://open-data.cui.wroclaw.pl/hdb/ft/6/',
    cities: ['wroclaw'],
  },
  {
    name: 'ZTP w Krakowie',
    url: 'https://www.ztp.krakow.pl',
    cities: ['krakow'],
    licence: CC_BY_4,
  },
  {
    name: 'ZTM Gdańsk',
    url: 'https://ckan.multimediagdansk.pl',
    cities: ['gdansk'],
    licence: CC_BY,
  },
  {
    name: 'Transport for London',
    url: 'https://tfl.gov.uk/info-for/open-data-users/',
    cities: ['greater-london'],
    wording: 'Powered by TfL Open Data',
  },
  {
    name: 'Bus Open Data Service',
    url: 'https://www.bus-data.dft.gov.uk/',
    cities: ['greater-london'],
    licence: OGL_3,
    wording: 'Contains public sector information licensed under the Open Government Licence v3.0.',
  },
  {
    name: 'TMB',
    url: 'https://www.tmb.cat',
    cities: ['barcelona'],
    needsUpdateDate: true,
  },
  {
    name: 'Roma Servizi per la Mobilità',
    url: 'https://romamobilita.it',
    cities: ['roma'],
    licence: CC_BY_3_IT,
  },
]

export const OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright'
