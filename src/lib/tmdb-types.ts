/**
 * TMDB types — only the fields this app consumes.
 */

export interface Genre {
  id: number;
  name: string;
}

export interface Company {
  id: number;
  name: string;
  logo_path: string | null;
  origin_country: string;
}

export interface Country {
  iso_3166_1: string;
  name: string;
}

export interface SpokenLanguage {
  english_name: string;
  iso_639_1: string;
  name: string;
}

export interface MovieSummary {
  id: number;
  title: string;
  original_title?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  original_language?: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genre_ids?: number[];
  adult?: boolean;
  media_type?: 'movie' | 'person';
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  credit_id: string;
  order: number;
  profile_path: string | null;
  adult?: boolean;
  gender?: number;
  known_for_department?: string;
  original_name?: string;
  popularity?: number;
}

export interface CrewMember {
  id: number;
  name: string;
  job: string;
  department: string;
  credit_id: string;
  profile_path: string | null;
  adult?: boolean;
  gender?: number;
  original_name?: string;
}

export interface Credits {
  id: number;
  cast: CastMember[];
  crew: CrewMember[];
}

export interface Video {
  id: string;
  iso_639_1: string;
  iso_3166_1: string;
  key: string;
  name: string;
  site: string;
  size: number;
  type: string;
  official: boolean;
  published_at: string;
}

export interface ImageSet {
  id: number;
  backdrops: ImageItem[];
  posters: ImageItem[];
  logos: ImageItem[];
}

export interface ImageItem {
  aspect_ratio: number;
  height: number;
  width: number;
  file_path: string;
  vote_average: number;
  vote_count: number;
  iso_639_1: string | null;
}

export interface Review {
  id: string;
  author: string;
  content: string;
  created_at: string;
  updated_at: string;
  url: string;
  author_details: {
    name: string;
    username: string;
    avatar_path: string | null;
    rating: number | null;
  };
}

export interface Keyword {
  id: number;
  name: string;
}

export interface ReleaseDateEntry {
  certification: string;
  iso_639_1?: string;
  note?: string;
  release_date: string;
  type: number;
}

export interface ReleaseDateCountry {
  iso_3166_1: string;
  release_dates: ReleaseDateEntry[];
}

export interface ExternalIds {
  imdb_id: string | null;
  facebook_id: string | null;
  instagram_id: string | null;
  twitter_id: string | null;
  wikidata_id: string | null;
}

export interface MovieDetail {
  id: number;
  imdb_id: string | null;
  title: string;
  original_title: string;
  original_language: string;
  tagline: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  runtime: number | null;
  status: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  budget: number;
  revenue: number;
  homepage: string | null;
  adult: boolean;
  genres: Genre[];
  production_companies: Company[];
  production_countries: Country[];
  spoken_languages: SpokenLanguage[];
  belongs_to_collection: {
    id: number;
    name: string;
    poster_path: string | null;
    backdrop_path: string | null;
  } | null;
  credits?: Credits;
  videos?: { results: Video[] };
  images?: ImageSet;
  similar?: { results: MovieSummary[] };
  recommendations?: { results: MovieSummary[] };
  reviews?: { results: Review[]; total_results: number };
  keywords?: { keywords: Keyword[] };
  release_dates?: { results: ReleaseDateCountry[] };
  external_ids?: ExternalIds;
}

export interface Provider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  display_priority: number;
}

export interface WatchProviderRegion {
  link?: string;
  flatrate?: Provider[];
  free?: Provider[];
  ads?: Provider[];
  rent?: Provider[];
  buy?: Provider[];
}

export interface WatchProviders {
  id: number;
  results: Record<string, WatchProviderRegion>;
}

export interface PersonCredit {
  id: number;
  media_type: 'movie' | 'tv';
  adult?: boolean;
  title?: string;
  name?: string;
  character?: string;
  original_title?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  overview: string;
  genre_ids?: number[];
  job?: string;
  department?: string;
  credit_id: string;
  order?: number;
}

export interface PersonDetail {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  profile_path: string | null;
  known_for_department: string;
  popularity: number;
  gender: number;
  homepage: string | null;
  also_known_as: string[];
  combined_credits?: {
    cast: PersonCredit[];
    crew: PersonCredit[];
  };
  external_ids?: ExternalIds;
  images?: { profiles: ImageItem[] };
}

export interface CollectionDetail {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  parts: MovieSummary[];
}

export interface SearchPerson {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department: string;
  popularity: number;
  known_for: Array<{
    id: number;
    title?: string;
    name?: string;
    poster_path: string | null;
    media_type: string;
    release_date?: string;
    first_air_date?: string;
  }>;
}

export interface Paged<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface RegionInfo {
  iso_3166_1: string;
  english_name: string;
  native_name: string;
}
