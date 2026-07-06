export interface Neighborhood {
  name: string;
  commune: string;
  subPrefecture: string;
  department: string;
  region: string;
  district: string;
}

export interface Commune {
  name: string;
  neighborhoods: string[];
}

export interface SubPrefecture {
  name: string;
  communes: Commune[];
}

export interface Department {
  name: string;
  subPrefectures: SubPrefecture[];
}

export interface Region {
  name: string;
  departments: Department[];
}

export interface District {
  name: string;
  regions: Region[];
}

// Côte d'Ivoire official hierarchical locations
export const DISTRICTS: District[] = [
  {
    name: "Comoé",
    regions: [
      {
        name: "Sud-Comoé",
        departments: [
          {
            name: "Grand-Bassam",
            subPrefectures: [
              {
                name: "Grand-Bassam",
                communes: [
                  {
                    name: "Grand-Bassam",
                    neighborhoods: ["Modeste"]
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  }
];

// Backward-compatible structures for existing code
export interface City {
  name: string;
  country: string;
  neighborhoods: string[];
}

export interface Country {
  name: string;
  cities: City[];
}

export const COUNTRIES: Country[] = [
  {
    name: "Côte d'Ivoire",
    cities: [
      {
        name: "Grand-Bassam",
        country: "Côte d'Ivoire",
        neighborhoods: ["Modeste"]
      }
    ]
  }
];

export const DEFAULT_COUNTRY = "Côte d'Ivoire";
export const DEFAULT_CITY = "Grand-Bassam";
export const DEFAULT_NEIGHBORHOOD = "Modeste";

export const DEFAULT_DISTRICT = "Comoé";
export const DEFAULT_REGION = "Sud-Comoé";
export const DEFAULT_DEPARTMENT = "Grand-Bassam";
export const DEFAULT_SUB_PREFECTURE = "Grand-Bassam";
export const DEFAULT_COMMUNE = "Grand-Bassam";
export const DEFAULT_QUARTIER = "Modeste";

export const getFlattenedNeighborhoods = (): string[] => {
  const list: string[] = [];
  DISTRICTS.forEach(d => {
    d.regions.forEach(r => {
      r.departments.forEach(dep => {
        dep.subPrefectures.forEach(sp => {
          sp.communes.forEach(c => {
            c.neighborhoods.forEach(n => {
              if (!list.includes(n)) {
                list.push(n);
              }
            });
          });
        });
      });
    });
  });
  return list;
};

export interface FullLocationHierarchy {
  district: string;
  region: string;
  department: string;
  subPrefecture: string;
  commune: string;
  neighborhood: string;
}

export const findHierarchyByNeighborhood = (neighborhoodName: string): FullLocationHierarchy => {
  const result: FullLocationHierarchy = {
    district: DEFAULT_DISTRICT,
    region: DEFAULT_REGION,
    department: DEFAULT_DEPARTMENT,
    subPrefecture: DEFAULT_SUB_PREFECTURE,
    commune: DEFAULT_COMMUNE,
    neighborhood: neighborhoodName
  };

  for (const d of DISTRICTS) {
    for (const r of d.regions) {
      for (const dep of r.departments) {
        for (const sp of dep.subPrefectures) {
          for (const c of sp.communes) {
            if (c.neighborhoods.includes(neighborhoodName)) {
              return {
                district: d.name,
                region: r.name,
                department: dep.name,
                subPrefecture: sp.name,
                commune: c.name,
                neighborhood: neighborhoodName
              };
            }
          }
        }
      }
    }
  }

  return result;
};
