// 2027 dates for every holiday occasion. Checked Dec 16, 2026 against
// timeanddate.com, drikpanchang.com, hebcal.com and official holiday lists.
// Islamic dates are astronomical estimates: they are marked expected because the
// actual day depends on moon sighting and can differ by a day between countries.
export interface HolidayRow { where: string; date: string; end?: string; expected?: boolean }
export interface HolidayYear { slug: string; rows: HolidayRow[] }

export const HOLIDAYS_2027: HolidayYear[] = [
  {
    "slug": "valentines-day",
    "rows": [
      {
        "where": "",
        "date": "2027-02-14"
      }
    ]
  },
  {
    "slug": "mothers-day",
    "rows": [
      {
        "where": "US, Canada, Australia, Brazil, India, Japan, Germany, Italy, NL",
        "date": "2027-05-09"
      },
      {
        "where": "UK and Ireland (Mothering Sunday)",
        "date": "2027-03-07"
      },
      {
        "where": "Mexico",
        "date": "2027-05-10"
      },
      {
        "where": "France (last Sunday of May)",
        "date": "2027-05-30"
      },
      {
        "where": "Russia (last Sunday of November)",
        "date": "2027-11-28"
      },
      {
        "where": "Arab world",
        "date": "2027-03-21"
      },
      {
        "where": "Thailand",
        "date": "2027-08-12"
      },
      {
        "where": "Spain (first Sunday of May)",
        "date": "2027-05-02"
      },
      {
        "where": "Poland",
        "date": "2027-05-26"
      },
      {
        "where": "South Korea (Parents' Day)",
        "date": "2027-05-08"
      },
      {
        "where": "Indonesia",
        "date": "2027-12-22"
      }
    ]
  },
  {
    "slug": "fathers-day",
    "rows": [
      {
        "where": "US, UK, Canada, India, Japan, Netherlands (3rd Sunday of June)",
        "date": "2027-06-20"
      },
      {
        "where": "Australia and New Zealand (1st Sunday of September)",
        "date": "2027-09-05"
      },
      {
        "where": "Germany (Ascension Day)",
        "date": "2027-05-06"
      },
      {
        "where": "Italy, Spain, Portugal (St Joseph's Day)",
        "date": "2027-03-19"
      },
      {
        "where": "Brazil (2nd Sunday of August)",
        "date": "2027-08-08"
      },
      {
        "where": "South Korea (Parents' Day)",
        "date": "2027-05-08"
      },
      {
        "where": "Poland",
        "date": "2027-06-23"
      },
      {
        "where": "Indonesia",
        "date": "2027-11-12"
      },
      {
        "where": "Thailand",
        "date": "2027-12-05"
      }
    ]
  },
  {
    "slug": "womens-day",
    "rows": [
      {
        "where": "",
        "date": "2027-03-08"
      }
    ]
  },
  {
    "slug": "teachers-day",
    "rows": [
      {
        "where": "World Teachers' Day, Russia",
        "date": "2027-10-05"
      },
      {
        "where": "US (Teacher Appreciation Day)",
        "date": "2027-05-04"
      },
      {
        "where": "India",
        "date": "2027-09-05"
      },
      {
        "where": "China",
        "date": "2027-09-10"
      },
      {
        "where": "Turkey",
        "date": "2027-11-24"
      },
      {
        "where": "Vietnam",
        "date": "2027-11-20"
      },
      {
        "where": "Indonesia",
        "date": "2027-11-25"
      },
      {
        "where": "South Korea, Mexico",
        "date": "2027-05-15"
      },
      {
        "where": "Brazil",
        "date": "2027-10-15"
      },
      {
        "where": "Poland",
        "date": "2027-10-14"
      },
      {
        "where": "Thailand",
        "date": "2027-01-16"
      },
      {
        "where": "Spain",
        "date": "2027-11-27"
      }
    ]
  },
  {
    "slug": "christmas",
    "rows": [
      {
        "where": "",
        "date": "2027-12-25"
      }
    ]
  },
  {
    "slug": "new-year",
    "rows": [
      {
        "where": "",
        "date": "2027-01-01"
      }
    ]
  },
  {
    "slug": "hanukkah",
    "rows": [
      {
        "where": "",
        "date": "2027-12-24",
        "end": "2028-01-01"
      }
    ]
  },
  {
    "slug": "diwali",
    "rows": [
      {
        "where": "India (Lakshmi Puja)",
        "date": "2027-10-29"
      },
      {
        "where": "US and Americas (Lakshmi Puja)",
        "date": "2027-10-28"
      }
    ]
  },
  {
    "slug": "holi",
    "rows": [
      {
        "where": "",
        "date": "2027-03-22"
      }
    ]
  },
  {
    "slug": "raksha-bandhan",
    "rows": [
      {
        "where": "India",
        "date": "2027-08-17"
      },
      {
        "where": "US (drikpanchang, Atlanta)",
        "date": "2027-08-16"
      }
    ]
  },
  {
    "slug": "ramadan",
    "rows": [
      {
        "where": "Saudi Arabia, Gulf (Umm al-Qura)",
        "date": "2027-02-08",
        "end": "2027-03-08",
        "expected": true
      },
      {
        "where": "Most other countries",
        "date": "2027-02-08",
        "end": "2027-03-09",
        "expected": true
      }
    ]
  },
  {
    "slug": "eid-al-fitr",
    "rows": [
      {
        "where": "Saudi Arabia, Gulf (Umm al-Qura)",
        "date": "2027-03-09",
        "expected": true
      },
      {
        "where": "US, UK, India and most sighting-based countries",
        "date": "2027-03-10",
        "expected": true
      }
    ]
  },
  {
    "slug": "eid-al-adha",
    "rows": [
      {
        "where": "Saudi Arabia, Gulf (Umm al-Qura)",
        "date": "2027-05-16",
        "expected": true
      },
      {
        "where": "US, UK and most sighting-based countries",
        "date": "2027-05-17",
        "expected": true
      }
    ]
  },
  {
    "slug": "lunar-new-year",
    "rows": [
      {
        "where": "China, Vietnam, most of Asia",
        "date": "2027-02-06"
      },
      {
        "where": "South Korea (Seollal)",
        "date": "2027-02-07"
      }
    ]
  },
  {
    "slug": "mid-autumn-festival",
    "rows": [
      {
        "where": "",
        "date": "2027-09-15"
      }
    ]
  },
  {
    "slug": "chuseok",
    "rows": [
      {
        "where": "South Korea",
        "date": "2027-09-15"
      }
    ]
  },
  {
    "slug": "songkran",
    "rows": [
      {
        "where": "Thailand",
        "date": "2027-04-13",
        "end": "2027-04-15"
      }
    ]
  },
  {
    "slug": "nowruz",
    "rows": [
      {
        "where": "Iran, Persian diaspora (1 Farvardin 1406)",
        "date": "2027-03-21"
      },
      {
        "where": "March equinox (UTC 20:24)",
        "date": "2027-03-20"
      }
    ]
  },
  {
    "slug": "easter",
    "rows": [
      {
        "where": "Western (Catholic, Protestant)",
        "date": "2027-03-28"
      },
      {
        "where": "Orthodox",
        "date": "2027-05-02"
      }
    ]
  },
  {
    "slug": "thanksgiving",
    "rows": [
      {
        "where": "US (4th Thursday of November)",
        "date": "2027-11-25"
      },
      {
        "where": "Canada (2nd Monday of October)",
        "date": "2027-10-11"
      }
    ]
  },
  {
    "slug": "halloween",
    "rows": [
      {
        "where": "",
        "date": "2027-10-31"
      }
    ]
  },
  {
    "slug": "nurses-day",
    "rows": [
      {
        "where": "International Nurses Day",
        "date": "2027-05-12"
      },
      {
        "where": "US (National Nurses Day, start of Nurses Week)",
        "date": "2027-05-06",
        "end": "2027-05-12"
      }
    ]
  },
  {
    "slug": "doctors-day",
    "rows": [
      {
        "where": "US",
        "date": "2027-03-30"
      },
      {
        "where": "India",
        "date": "2027-07-01"
      },
      {
        "where": "Brazil",
        "date": "2027-10-18"
      },
      {
        "where": "Vietnam",
        "date": "2027-02-27"
      },
      {
        "where": "Turkey",
        "date": "2027-03-14"
      },
      {
        "where": "Russia (3rd Sunday of June)",
        "date": "2027-06-20"
      }
    ]
  },
  {
    "slug": "childrens-day",
    "rows": [
      {
        "where": "Universal Children's Day (UN)",
        "date": "2027-11-20"
      },
      {
        "where": "Russia, China, Poland, Vietnam and many others",
        "date": "2027-06-01"
      },
      {
        "where": "India",
        "date": "2027-11-14"
      },
      {
        "where": "Japan, South Korea",
        "date": "2027-05-05"
      },
      {
        "where": "Turkey",
        "date": "2027-04-23"
      },
      {
        "where": "Mexico",
        "date": "2027-04-30"
      },
      {
        "where": "Brazil",
        "date": "2027-10-12"
      },
      {
        "where": "Thailand (2nd Saturday of January)",
        "date": "2027-01-09"
      },
      {
        "where": "Indonesia",
        "date": "2027-07-23"
      }
    ]
  },
  {
    "slug": "kwanzaa",
    "rows": [
      {
        "where": "",
        "date": "2027-12-26",
        "end": "2028-01-01"
      }
    ]
  },
  {
    "slug": "vesak",
    "rows": [
      {
        "where": "",
        "date": "2027-05-20"
      }
    ]
  },
  {
    "slug": "navratri",
    "rows": [
      {
        "where": "Sharad Navratri (India)",
        "date": "2027-09-30",
        "end": "2027-10-08"
      },
      {
        "where": "Chaitra Navratri (India)",
        "date": "2027-04-07",
        "end": "2027-04-15"
      }
    ]
  },
  {
    "slug": "dussehra",
    "rows": [
      {
        "where": "",
        "date": "2027-10-09"
      }
    ]
  },
  {
    "slug": "ganesh-chaturthi",
    "rows": [
      {
        "where": "",
        "date": "2027-09-04"
      }
    ]
  },
  {
    "slug": "st-patricks-day",
    "rows": [
      {
        "where": "",
        "date": "2027-03-17"
      }
    ]
  },
  {
    "slug": "mardi-gras",
    "rows": [
      {
        "where": "",
        "date": "2027-02-09"
      }
    ]
  },
  {
    "slug": "april-fools",
    "rows": [
      {
        "where": "",
        "date": "2027-04-01"
      }
    ]
  },
  {
    "slug": "earth-day",
    "rows": [
      {
        "where": "",
        "date": "2027-04-22"
      }
    ]
  },
  {
    "slug": "galentines-day",
    "rows": [
      {
        "where": "",
        "date": "2027-02-13"
      }
    ]
  },
  {
    "slug": "orthodox-christmas",
    "rows": [
      {
        "where": "",
        "date": "2027-01-07"
      }
    ]
  },
  {
    "slug": "makar-sankranti",
    "rows": [
      {
        "where": "India",
        "date": "2027-01-15"
      }
    ]
  },
  {
    "slug": "republic-day-india",
    "rows": [
      {
        "where": "India",
        "date": "2027-01-26"
      }
    ]
  },
  {
    "slug": "australia-day",
    "rows": [
      {
        "where": "Australia",
        "date": "2027-01-26"
      }
    ]
  },
  {
    "slug": "lantern-festival",
    "rows": [
      {
        "where": "",
        "date": "2027-02-20"
      }
    ]
  }
];

export const HOLIDAY_2027 = new Map(HOLIDAYS_2027.map((h) => [h.slug, h]));
