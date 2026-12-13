"use strict";

// src/engine/data/damodaran-jan-2026.json
var damodaran_jan_2026_default = {
  source: "Aswath Damodaran, Stern School of Business, New York University",
  asOf: "January 2026",
  fetchedAt: "2026-12-12",
  urls: {
    wacc: "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/wacc.html",
    margin: "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/margin.html",
    optvar: "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/optvar.html"
  },
  notes: "Bundled local snapshot for zero-egress Forge execution. Values are decimals (for example 0.0892 = 8.92%).",
  industryCount: 94,
  industries: [
    {
      industry: "Advertising",
      numberOfFirms: 52,
      beta: 1.21,
      costOfEquity: 0.0935,
      costOfDebt: 0.0529,
      wacc: 0.0781,
      taxRate: 0.0502,
      debtToCapital: 0.2867,
      grossMargin: 0.3624,
      ebitdaMargin: 0.1406,
      operatingMargin: 0.1007,
      netMargin: -3e-3,
      equityReturnStdDev: 0.6291,
      firmValueStdDev: 0.4888
    },
    {
      industry: "Aerospace/Defense",
      numberOfFirms: 79,
      beta: 0.95,
      costOfEquity: 0.0817,
      costOfDebt: 0.0529,
      wacc: 0.076,
      taxRate: 0.1158,
      debtToCapital: 0.1347,
      grossMargin: 0.1748,
      ebitdaMargin: 0.1069,
      operatingMargin: 0.0865,
      netMargin: 0.0499,
      equityReturnStdDev: 0.4645,
      firmValueStdDev: 0.415
    },
    {
      industry: "Air Transport",
      numberOfFirms: 23,
      beta: 1.19,
      costOfEquity: 0.0924,
      costOfDebt: 0.0529,
      wacc: 0.0672,
      taxRate: 0.0829,
      debtToCapital: 0.4769,
      grossMargin: 0.2479,
      ebitdaMargin: 0.1027,
      operatingMargin: 0.0532,
      netMargin: 0.0251,
      equityReturnStdDev: 0.59,
      firmValueStdDev: 0.3777
    },
    {
      industry: "Apparel",
      numberOfFirms: 35,
      beta: 0.94,
      costOfEquity: 0.0812,
      costOfDebt: 0.0529,
      wacc: 0.0713,
      taxRate: 0.0961,
      debtToCapital: 0.2383,
      grossMargin: 0.5688,
      ebitdaMargin: 0.1147,
      operatingMargin: 0.0911,
      netMargin: 0.0385,
      equityReturnStdDev: 0.4626,
      firmValueStdDev: 0.3764
    },
    {
      industry: "Auto & Truck",
      numberOfFirms: 33,
      beta: 1.46,
      costOfEquity: 0.1045,
      costOfDebt: 0.0529,
      wacc: 0.0938,
      taxRate: 0.0374,
      debtToCapital: 0.1645,
      grossMargin: 0.1041,
      ebitdaMargin: 0.0749,
      operatingMargin: 0.0232,
      netMargin: 0.0129,
      equityReturnStdDev: 0.6183,
      firmValueStdDev: 0.5381
    },
    {
      industry: "Auto Parts",
      numberOfFirms: 35,
      beta: 1.34,
      costOfEquity: 0.0992,
      costOfDebt: 0.0529,
      wacc: 0.0818,
      taxRate: 0.15,
      debtToCapital: 0.2931,
      grossMargin: 0.1584,
      ebitdaMargin: 0.0904,
      operatingMargin: 0.0567,
      netMargin: 72e-4,
      equityReturnStdDev: 0.4987,
      firmValueStdDev: 0.3851
    },
    {
      industry: "Bank (Money Center)",
      numberOfFirms: 15,
      beta: 0.76,
      costOfEquity: 0.0734,
      costOfDebt: 0.0473,
      wacc: 0.0498,
      taxRate: 0.1843,
      debtToCapital: 0.6215,
      grossMargin: 1,
      ebitdaMargin: 0,
      operatingMargin: 0,
      netMargin: 0.2889,
      equityReturnStdDev: 0.2274,
      firmValueStdDev: 0.1244
    },
    {
      industry: "Banks (Regional)",
      numberOfFirms: 568,
      beta: 0.4,
      costOfEquity: 0.0573,
      costOfDebt: 0.0473,
      wacc: 0.0498,
      taxRate: 0.1761,
      debtToCapital: 0.3425,
      grossMargin: 0.9962,
      ebitdaMargin: 0,
      operatingMargin: 0,
      netMargin: 0.2749,
      equityReturnStdDev: 0.2268,
      firmValueStdDev: 0.1669
    },
    {
      industry: "Beverage (Alcoholic)",
      numberOfFirms: 14,
      beta: 0.81,
      costOfEquity: 0.0757,
      costOfDebt: 0.0529,
      wacc: 0.0648,
      taxRate: 0.1235,
      debtToCapital: 0.3024,
      grossMargin: 0.4696,
      ebitdaMargin: 0.2952,
      operatingMargin: 0.2276,
      netMargin: 56e-4,
      equityReturnStdDev: 0.5596,
      firmValueStdDev: 0.4283
    },
    {
      industry: "Beverage (Soft)",
      numberOfFirms: 27,
      beta: 0.64,
      costOfEquity: 0.0681,
      costOfDebt: 0.0529,
      wacc: 0.0633,
      taxRate: 0.0685,
      debtToCapital: 0.1707,
      grossMargin: 0.5474,
      ebitdaMargin: 0.2278,
      operatingMargin: 0.2053,
      netMargin: 0.134,
      equityReturnStdDev: 0.5789,
      firmValueStdDev: 0.501
    },
    {
      industry: "Broadcasting",
      numberOfFirms: 24,
      beta: 0.47,
      costOfEquity: 0.0605,
      costOfDebt: 0.0529,
      wacc: 0.0509,
      taxRate: 0.0773,
      debtToCapital: 0.4619,
      grossMargin: 0.3813,
      ebitdaMargin: 0.1821,
      operatingMargin: 0.1233,
      netMargin: 0.0206,
      equityReturnStdDev: 0.4662,
      firmValueStdDev: 0.3033
    },
    {
      industry: "Brokerage & Investment Banking",
      numberOfFirms: 32,
      beta: 1.17,
      costOfEquity: 0.0917,
      costOfDebt: 0.0507,
      wacc: 0.0608,
      taxRate: 0.1527,
      debtToCapital: 0.5755,
      grossMargin: 0.5327,
      ebitdaMargin: 0,
      operatingMargin: 0,
      netMargin: 0.1445,
      equityReturnStdDev: 0.3661,
      firmValueStdDev: 0.2106
    },
    {
      industry: "Building Materials",
      numberOfFirms: 41,
      beta: 1.11,
      costOfEquity: 0.0891,
      costOfDebt: 0.0507,
      wacc: 0.0785,
      taxRate: 0.1802,
      debtToCapital: 0.2063,
      grossMargin: 0.3094,
      ebitdaMargin: 0.1732,
      operatingMargin: 0.1264,
      netMargin: 0.0742,
      equityReturnStdDev: 0.3528,
      firmValueStdDev: 0.2957
    },
    {
      industry: "Business & Consumer Services",
      numberOfFirms: 155,
      beta: 0.89,
      costOfEquity: 0.0791,
      costOfDebt: 0.0507,
      wacc: 0.0723,
      taxRate: 0.1038,
      debtToCapital: 0.1647,
      grossMargin: 0.3338,
      ebitdaMargin: 0.1565,
      operatingMargin: 0.1227,
      netMargin: 0.0703,
      equityReturnStdDev: 0.4111,
      firmValueStdDev: 0.3577
    },
    {
      industry: "Cable TV",
      numberOfFirms: 9,
      beta: 0.74,
      costOfEquity: 0.0725,
      costOfDebt: 0.0507,
      wacc: 0.052,
      taxRate: 0.1064,
      debtToCapital: 0.595,
      grossMargin: 0.6291,
      ebitdaMargin: 0.3237,
      operatingMargin: 0.1849,
      netMargin: 0.0708,
      equityReturnStdDev: 0.4404,
      firmValueStdDev: 0.248
    },
    {
      industry: "Chemical (Basic)",
      numberOfFirms: 29,
      beta: 1.01,
      costOfEquity: 0.0846,
      costOfDebt: 0.0529,
      wacc: 0.0622,
      taxRate: 0.0768,
      debtToCapital: 0.4984,
      grossMargin: 0.0931,
      ebitdaMargin: 0.1234,
      operatingMargin: 0.0267,
      netMargin: -0.0373,
      equityReturnStdDev: 0.4581,
      firmValueStdDev: 0.2866
    },
    {
      industry: "Chemical (Diversified)",
      numberOfFirms: 4,
      beta: 0.85,
      costOfEquity: 0.0774,
      costOfDebt: 0.0507,
      wacc: 0.0523,
      taxRate: 0,
      debtToCapital: 0.6378,
      grossMargin: 0.1532,
      ebitdaMargin: 0.0968,
      operatingMargin: 0.0329,
      netMargin: -0.0535,
      equityReturnStdDev: 0.3904,
      firmValueStdDev: 0.2097
    },
    {
      industry: "Chemical (Specialty)",
      numberOfFirms: 59,
      beta: 0.97,
      costOfEquity: 0.0828,
      costOfDebt: 0.0507,
      wacc: 0.0725,
      taxRate: 0.1368,
      debtToCapital: 0.2301,
      grossMargin: 0.3512,
      ebitdaMargin: 0.1801,
      operatingMargin: 0.1217,
      netMargin: 0.0291,
      equityReturnStdDev: 0.4231,
      firmValueStdDev: 0.3468
    },
    {
      industry: "Coal & Related Energy",
      numberOfFirms: 16,
      beta: 1.07,
      costOfEquity: 0.0873,
      costOfDebt: 0.0529,
      wacc: 0.0841,
      taxRate: 0.0313,
      debtToCapital: 0.0667,
      grossMargin: 0.1486,
      ebitdaMargin: 0.1304,
      operatingMargin: -0.0402,
      netMargin: -0.0213,
      equityReturnStdDev: 0.6431,
      firmValueStdDev: 0.609
    },
    {
      industry: "Computer Services",
      numberOfFirms: 64,
      beta: 1.09,
      costOfEquity: 0.088,
      costOfDebt: 0.0529,
      wacc: 0.0783,
      taxRate: 0.1053,
      debtToCapital: 0.2006,
      grossMargin: 0.2426,
      ebitdaMargin: 0.0898,
      operatingMargin: 0.0741,
      netMargin: 0.0445,
      equityReturnStdDev: 0.5343,
      firmValueStdDev: 0.45
    },
    {
      industry: "Computers/Peripherals",
      numberOfFirms: 36,
      beta: 1.35,
      costOfEquity: 0.0997,
      costOfDebt: 0.0529,
      wacc: 0.0971,
      taxRate: 0.0591,
      debtToCapital: 0.0442,
      grossMargin: 0.3836,
      ebitdaMargin: 0.2532,
      operatingMargin: 0.2248,
      netMargin: 0.1778,
      equityReturnStdDev: 0.5458,
      firmValueStdDev: 0.5265
    },
    {
      industry: "Construction Supplies",
      numberOfFirms: 40,
      beta: 1.15,
      costOfEquity: 0.0908,
      costOfDebt: 0.0507,
      wacc: 0.0829,
      taxRate: 0.1604,
      debtToCapital: 0.1498,
      grossMargin: 0.2552,
      ebitdaMargin: 0.1946,
      operatingMargin: 0.1523,
      netMargin: 0.1078,
      equityReturnStdDev: 0.3551,
      firmValueStdDev: 0.3131
    },
    {
      industry: "Diversified",
      numberOfFirms: 20,
      beta: 0.88,
      costOfEquity: 0.0788,
      costOfDebt: 0.0473,
      wacc: 0.073,
      taxRate: 0.0276,
      debtToCapital: 0.1346,
      grossMargin: 0.2581,
      ebitdaMargin: 0.3127,
      operatingMargin: 0.2273,
      netMargin: 0.1637,
      equityReturnStdDev: 0.2841,
      firmValueStdDev: 0.2539
    },
    {
      industry: "Drugs (Biotechnology)",
      numberOfFirms: 496,
      beta: 1.14,
      costOfEquity: 0.0901,
      costOfDebt: 0.0602,
      wacc: 0.0849,
      taxRate: 0.0108,
      debtToCapital: 0.1154,
      grossMargin: 0.6078,
      ebitdaMargin: 0.1538,
      operatingMargin: 0.0897,
      netMargin: -0.05,
      equityReturnStdDev: 0.7568,
      firmValueStdDev: 0.6876
    },
    {
      industry: "Drugs (Pharmaceutical)",
      numberOfFirms: 228,
      beta: 0.98,
      costOfEquity: 0.0833,
      costOfDebt: 0.0602,
      wacc: 0.0785,
      taxRate: 0.0299,
      debtToCapital: 0.1269,
      grossMargin: 0.7173,
      ebitdaMargin: 0.3359,
      operatingMargin: 0.2954,
      netMargin: 0.1854,
      equityReturnStdDev: 0.7664,
      firmValueStdDev: 0.6895
    },
    {
      industry: "Education",
      numberOfFirms: 32,
      beta: 0.78,
      costOfEquity: 0.0743,
      costOfDebt: 0.0529,
      wacc: 0.0675,
      taxRate: 0.1554,
      debtToCapital: 0.196,
      grossMargin: 0.4582,
      ebitdaMargin: 0.1657,
      operatingMargin: 0.1401,
      netMargin: 0.0879,
      equityReturnStdDev: 0.4724,
      firmValueStdDev: 0.3996
    },
    {
      industry: "Electrical Equipment",
      numberOfFirms: 112,
      beta: 1.25,
      costOfEquity: 0.0953,
      costOfDebt: 0.0602,
      wacc: 0.0899,
      taxRate: 0.0482,
      debtToCapital: 0.1072,
      grossMargin: 0.3182,
      ebitdaMargin: 0.1265,
      operatingMargin: 0.0953,
      netMargin: 94e-4,
      equityReturnStdDev: 0.7271,
      firmValueStdDev: 0.6653
    },
    {
      industry: "Electronics (Consumer & Office)",
      numberOfFirms: 8,
      beta: 0.87,
      costOfEquity: 0.0781,
      costOfDebt: 0.0602,
      wacc: 0.0763,
      taxRate: 0,
      debtToCapital: 0.0549,
      grossMargin: 0.3877,
      ebitdaMargin: -0.0265,
      operatingMargin: -0.0449,
      netMargin: -0.0942,
      equityReturnStdDev: 0.7018,
      firmValueStdDev: 0.6712
    },
    {
      industry: "Electronics (General)",
      numberOfFirms: 114,
      beta: 0.97,
      costOfEquity: 0.0828,
      costOfDebt: 0.0529,
      wacc: 0.0785,
      taxRate: 0.0804,
      debtToCapital: 0.0992,
      grossMargin: 0.2676,
      ebitdaMargin: 0.1236,
      operatingMargin: 0.1042,
      netMargin: 0.0647,
      equityReturnStdDev: 0.5184,
      firmValueStdDev: 0.4776
    },
    {
      industry: "Engineering/Construction",
      numberOfFirms: 48,
      beta: 1.21,
      costOfEquity: 0.0935,
      costOfDebt: 0.0529,
      wacc: 0.0869,
      taxRate: 0.1364,
      debtToCapital: 0.1229,
      grossMargin: 0.1546,
      ebitdaMargin: 0.0796,
      operatingMargin: 0.0649,
      netMargin: 0.0594,
      equityReturnStdDev: 0.4592,
      firmValueStdDev: 0.4145
    },
    {
      industry: "Entertainment",
      numberOfFirms: 92,
      beta: 0.83,
      costOfEquity: 0.0763,
      costOfDebt: 0.0529,
      wacc: 0.0713,
      taxRate: 0.033,
      debtToCapital: 0.1373,
      grossMargin: 0.4139,
      ebitdaMargin: 0.1777,
      operatingMargin: 0.106,
      netMargin: 0.0443,
      equityReturnStdDev: 0.4871,
      firmValueStdDev: 0.4342
    },
    {
      industry: "Environmental & Waste Services",
      numberOfFirms: 53,
      beta: 0.95,
      costOfEquity: 0.0817,
      costOfDebt: 0.0529,
      wacc: 0.0743,
      taxRate: 0.0427,
      debtToCapital: 0.1766,
      grossMargin: 0.363,
      ebitdaMargin: 0.2099,
      operatingMargin: 0.1461,
      netMargin: 0.0824,
      equityReturnStdDev: 0.5491,
      firmValueStdDev: 0.4727
    },
    {
      industry: "Farming/Agriculture",
      numberOfFirms: 35,
      beta: 1.13,
      costOfEquity: 0.0899,
      costOfDebt: 0.0529,
      wacc: 0.0727,
      taxRate: 0.0629,
      debtToCapital: 0.3414,
      grossMargin: 0.1309,
      ebitdaMargin: 0.0804,
      operatingMargin: 0.0545,
      netMargin: 0.0391,
      equityReturnStdDev: 0.5079,
      firmValueStdDev: 0.374
    },
    {
      industry: "Financial Svcs. (Non-bank & Insurance)",
      numberOfFirms: 176,
      beta: 0.97,
      costOfEquity: 0.0827,
      costOfDebt: 0.0507,
      wacc: 0.05,
      taxRate: 0.1206,
      debtToCapital: 0.7313,
      grossMargin: 0.692,
      ebitdaMargin: 0.2102,
      operatingMargin: 0.1848,
      netMargin: 0.2219,
      equityReturnStdDev: 0.4247,
      firmValueStdDev: 0.2065
    },
    {
      industry: "Food Processing",
      numberOfFirms: 78,
      beta: 0.61,
      costOfEquity: 0.0666,
      costOfDebt: 0.0507,
      wacc: 0.0579,
      taxRate: 0.1037,
      debtToCapital: 0.3043,
      grossMargin: 0.2323,
      ebitdaMargin: 0.1525,
      operatingMargin: 0.1063,
      netMargin: 0.0282,
      equityReturnStdDev: 0.4347,
      firmValueStdDev: 0.332
    },
    {
      industry: "Food Wholesalers",
      numberOfFirms: 13,
      beta: 0.87,
      costOfEquity: 0.0782,
      costOfDebt: 0.0507,
      wacc: 0.0653,
      taxRate: 0.0915,
      debtToCapital: 0.3196,
      grossMargin: 0.1544,
      ebitdaMargin: 0.0371,
      operatingMargin: 0.0261,
      netMargin: 0.0117,
      equityReturnStdDev: 0.3398,
      firmValueStdDev: 0.2557
    },
    {
      industry: "Furn/Home Furnishings",
      numberOfFirms: 27,
      beta: 0.82,
      costOfEquity: 0.0762,
      costOfDebt: 0.0529,
      wacc: 0.0653,
      taxRate: 0.1138,
      debtToCapital: 0.2974,
      grossMargin: 0.3028,
      ebitdaMargin: 0.0975,
      operatingMargin: 0.0659,
      netMargin: 0.011,
      equityReturnStdDev: 0.5151,
      firmValueStdDev: 0.3961
    },
    {
      industry: "Green & Renewable Energy",
      numberOfFirms: 15,
      beta: 0.86,
      costOfEquity: 0.0777,
      costOfDebt: 0.0602,
      wacc: 0.0604,
      taxRate: 0,
      debtToCapital: 0.5308,
      grossMargin: 0.5524,
      ebitdaMargin: 0.5845,
      operatingMargin: 0.1987,
      netMargin: -0.1083,
      equityReturnStdDev: 0.6514,
      firmValueStdDev: 0.3935
    },
    {
      industry: "Healthcare Products",
      numberOfFirms: 204,
      beta: 0.91,
      costOfEquity: 0.08,
      costOfDebt: 0.0529,
      wacc: 0.0754,
      taxRate: 0.0485,
      debtToCapital: 0.1134,
      grossMargin: 0.54,
      ebitdaMargin: 0.2034,
      operatingMargin: 0.1534,
      netMargin: 0.0961,
      equityReturnStdDev: 0.6179,
      firmValueStdDev: 0.5624
    },
    {
      industry: "Healthcare Support Services",
      numberOfFirms: 104,
      beta: 0.87,
      costOfEquity: 0.0784,
      costOfDebt: 0.0529,
      wacc: 0.0683,
      taxRate: 0.098,
      debtToCapital: 0.2616,
      grossMargin: 0.1208,
      ebitdaMargin: 0.0387,
      operatingMargin: 0.03,
      netMargin: 0.0125,
      equityReturnStdDev: 0.4724,
      firmValueStdDev: 0.376
    },
    {
      industry: "Heathcare Information and Technology",
      numberOfFirms: 115,
      beta: 1.11,
      costOfEquity: 0.0889,
      costOfDebt: 0.0529,
      wacc: 0.0822,
      taxRate: 0.0638,
      debtToCapital: 0.136,
      grossMargin: 0.4832,
      ebitdaMargin: 0.205,
      operatingMargin: 0.1471,
      netMargin: 0.0745,
      equityReturnStdDev: 0.6378,
      firmValueStdDev: 0.5692
    },
    {
      industry: "Homebuilding",
      numberOfFirms: 30,
      beta: 0.91,
      costOfEquity: 0.0801,
      costOfDebt: 0.0507,
      wacc: 0.0727,
      taxRate: 0.1699,
      debtToCapital: 0.1759,
      grossMargin: 0.227,
      ebitdaMargin: 0.1414,
      operatingMargin: 0.1257,
      netMargin: 0.0947,
      equityReturnStdDev: 0.3279,
      firmValueStdDev: 0.2825
    },
    {
      industry: "Hospitals/Healthcare Facilities",
      numberOfFirms: 31,
      beta: 0.8,
      costOfEquity: 0.0752,
      costOfDebt: 0.0529,
      wacc: 0.0619,
      taxRate: 0.1135,
      debtToCapital: 0.3747,
      grossMargin: 0.391,
      ebitdaMargin: 0.158,
      operatingMargin: 0.1336,
      netMargin: 0.063,
      equityReturnStdDev: 0.5646,
      firmValueStdDev: 0.4021
    },
    {
      industry: "Hotel/Gaming",
      numberOfFirms: 63,
      beta: 1.08,
      costOfEquity: 0.0877,
      costOfDebt: 0.0507,
      wacc: 0.0736,
      taxRate: 0.0831,
      debtToCapital: 0.2844,
      grossMargin: 0.6085,
      ebitdaMargin: 0.2445,
      operatingMargin: 0.1939,
      netMargin: 0.1038,
      equityReturnStdDev: 0.3965,
      firmValueStdDev: 0.3088
    },
    {
      industry: "Household Products",
      numberOfFirms: 110,
      beta: 0.82,
      costOfEquity: 0.0759,
      costOfDebt: 0.0529,
      wacc: 0.0703,
      taxRate: 0.065,
      debtToCapital: 0.1536,
      grossMargin: 0.5104,
      ebitdaMargin: 0.2234,
      operatingMargin: 0.1862,
      netMargin: 0.1168,
      equityReturnStdDev: 0.5546,
      firmValueStdDev: 0.4874
    },
    {
      industry: "Information Services",
      numberOfFirms: 15,
      beta: 0.92,
      costOfEquity: 0.0806,
      costOfDebt: 0.0507,
      wacc: 0.07,
      taxRate: 0.1816,
      debtToCapital: 0.2491,
      grossMargin: 0.3408,
      ebitdaMargin: 0.1728,
      operatingMargin: 0.1189,
      netMargin: 0.0653,
      equityReturnStdDev: 0.3238,
      firmValueStdDev: 0.2607
    },
    {
      industry: "Insurance (General)",
      numberOfFirms: 21,
      beta: 0.67,
      costOfEquity: 0.0695,
      costOfDebt: 0.0529,
      wacc: 0.0634,
      taxRate: 0.1277,
      debtToCapital: 0.204,
      grossMargin: 0.447,
      ebitdaMargin: 0.2357,
      operatingMargin: 0.2131,
      netMargin: 0.1237,
      equityReturnStdDev: 0.4607,
      firmValueStdDev: 0.3869
    },
    {
      industry: "Insurance (Life)",
      numberOfFirms: 20,
      beta: 0.64,
      costOfEquity: 0.0682,
      costOfDebt: 0.0507,
      wacc: 0.056,
      taxRate: 0.1519,
      debtToCapital: 0.4042,
      grossMargin: 0.2999,
      ebitdaMargin: 0.115,
      operatingMargin: 0.1061,
      netMargin: 0.078,
      equityReturnStdDev: 0.3515,
      firmValueStdDev: 0.2429
    },
    {
      industry: "Insurance (Prop/Cas.)",
      numberOfFirms: 57,
      beta: 0.48,
      costOfEquity: 0.0611,
      costOfDebt: 0.0473,
      wacc: 0.0578,
      taxRate: 0.1837,
      debtToCapital: 0.1291,
      grossMargin: 0.3019,
      ebitdaMargin: 0.1473,
      operatingMargin: 0.1525,
      netMargin: 0.1113,
      equityReturnStdDev: 0.287,
      firmValueStdDev: 0.2576
    },
    {
      industry: "Investments & Asset Management",
      numberOfFirms: 283,
      beta: 0.66,
      costOfEquity: 0.0689,
      costOfDebt: 0.0507,
      wacc: 0.0613,
      taxRate: 0.0353,
      debtToCapital: 0.2464,
      grossMargin: 0.6977,
      ebitdaMargin: 0.1165,
      operatingMargin: 0.255,
      netMargin: 0.1836,
      equityReturnStdDev: 0.3004,
      firmValueStdDev: 0.2426
    },
    {
      industry: "Machinery",
      numberOfFirms: 105,
      beta: 0.96,
      costOfEquity: 0.0825,
      costOfDebt: 0.0529,
      wacc: 0.077,
      taxRate: 0.1337,
      debtToCapital: 0.1281,
      grossMargin: 0.3747,
      ebitdaMargin: 0.1962,
      operatingMargin: 0.1586,
      netMargin: 0.1058,
      equityReturnStdDev: 0.4503,
      firmValueStdDev: 0.4047
    },
    {
      industry: "Metals & Mining",
      numberOfFirms: 73,
      beta: 1.04,
      costOfEquity: 0.086,
      costOfDebt: 0.0602,
      wacc: 0.082,
      taxRate: 0.0252,
      debtToCapital: 0.099,
      grossMargin: 0.3468,
      ebitdaMargin: 0.2936,
      operatingMargin: 0.2385,
      netMargin: 0.1052,
      equityReturnStdDev: 0.7756,
      firmValueStdDev: 0.7147
    },
    {
      industry: "Office Equipment & Services",
      numberOfFirms: 14,
      beta: 1.33,
      costOfEquity: 0.099,
      costOfDebt: 0.0507,
      wacc: 0.0792,
      taxRate: 0.123,
      debtToCapital: 0.3248,
      grossMargin: 0.4143,
      ebitdaMargin: 0.1433,
      operatingMargin: 0.1073,
      netMargin: 0.0438,
      equityReturnStdDev: 0.3961,
      firmValueStdDev: 0.2965
    },
    {
      industry: "Oil/Gas (Integrated)",
      numberOfFirms: 4,
      beta: 0.3,
      costOfEquity: 0.0529,
      costOfDebt: 0.0473,
      wacc: 0.0507,
      taxRate: 0.2824,
      debtToCapital: 0.1216,
      grossMargin: 0.3608,
      ebitdaMargin: 0.2167,
      operatingMargin: 0.1125,
      netMargin: 0.083,
      equityReturnStdDev: 0.2027,
      firmValueStdDev: 0.1832
    },
    {
      industry: "Oil/Gas (Production and Exploration)",
      numberOfFirms: 142,
      beta: 0.72,
      costOfEquity: 0.0717,
      costOfDebt: 0.0507,
      wacc: 0.0625,
      taxRate: 0.0666,
      debtToCapital: 0.2732,
      grossMargin: 0.5719,
      ebitdaMargin: 0.4321,
      operatingMargin: 0.2542,
      netMargin: 0.1463,
      equityReturnStdDev: 0.4222,
      firmValueStdDev: 0.3323
    },
    {
      industry: "Oil/Gas Distribution",
      numberOfFirms: 23,
      beta: 0.67,
      costOfEquity: 0.0693,
      costOfDebt: 0.0507,
      wacc: 0.0578,
      taxRate: 0.0917,
      debtToCapital: 0.3692,
      grossMargin: 0.4337,
      ebitdaMargin: 0.3274,
      operatingMargin: 0.2578,
      netMargin: 0.1335,
      equityReturnStdDev: 0.4224,
      firmValueStdDev: 0.3025
    },
    {
      industry: "Oilfield Svcs/Equip.",
      numberOfFirms: 97,
      beta: 0.95,
      costOfEquity: 0.0819,
      costOfDebt: 0.0529,
      wacc: 0.0704,
      taxRate: 0.0875,
      debtToCapital: 0.272,
      grossMargin: 0.1109,
      ebitdaMargin: 0.0776,
      operatingMargin: 0.0465,
      netMargin: 0.0234,
      equityReturnStdDev: 0.4832,
      firmValueStdDev: 0.3808
    },
    {
      industry: "Packaging & Container",
      numberOfFirms: 19,
      beta: 1.02,
      costOfEquity: 0.0851,
      costOfDebt: 0.0473,
      wacc: 0.0675,
      taxRate: 0.1557,
      debtToCapital: 0.3553,
      grossMargin: 0.2427,
      ebitdaMargin: 0.1436,
      operatingMargin: 0.0958,
      netMargin: 0.0448,
      equityReturnStdDev: 0.2545,
      firmValueStdDev: 0.1848
    },
    {
      industry: "Paper/Forest Products",
      numberOfFirms: 6,
      beta: 0.96,
      costOfEquity: 0.0822,
      costOfDebt: 0.0529,
      wacc: 0.0693,
      taxRate: 0.086,
      debtToCapital: 0.304,
      grossMargin: 0.1714,
      ebitdaMargin: 0.1465,
      operatingMargin: 0.0634,
      netMargin: 0.0344,
      equityReturnStdDev: 0.5694,
      firmValueStdDev: 0.4351
    },
    {
      industry: "Power",
      numberOfFirms: 46,
      beta: 0.48,
      costOfEquity: 0.061,
      costOfDebt: 0.0473,
      wacc: 0.0501,
      taxRate: 0.1275,
      debtToCapital: 0.4258,
      grossMargin: 0.4357,
      ebitdaMargin: 0.3533,
      operatingMargin: 0.2147,
      netMargin: 0.1273,
      equityReturnStdDev: 0.2538,
      firmValueStdDev: 0.1715
    },
    {
      industry: "Precious Metals",
      numberOfFirms: 56,
      beta: 0.84,
      costOfEquity: 0.0768,
      costOfDebt: 0.0602,
      wacc: 0.0747,
      taxRate: 0.0597,
      debtToCapital: 0.0679,
      grossMargin: 0.5502,
      ebitdaMargin: 0.3462,
      operatingMargin: 0.4039,
      netMargin: 0.2859,
      equityReturnStdDev: 0.6995,
      firmValueStdDev: 0.6617
    },
    {
      industry: "Publishing & Newspapers",
      numberOfFirms: 19,
      beta: 0.56,
      costOfEquity: 0.0646,
      costOfDebt: 0.0507,
      wacc: 0.0595,
      taxRate: 0.1021,
      debtToCapital: 0.1932,
      grossMargin: 0.5044,
      ebitdaMargin: 0.1318,
      operatingMargin: 0.0998,
      netMargin: 0.0819,
      equityReturnStdDev: 0.3593,
      firmValueStdDev: 0.3047
    },
    {
      industry: "R.E.I.T.",
      numberOfFirms: 190,
      beta: 0.64,
      costOfEquity: 0.0681,
      costOfDebt: 0.0473,
      wacc: 0.0532,
      taxRate: 0.0158,
      debtToCapital: 0.4579,
      grossMargin: 0.5808,
      ebitdaMargin: 0.4379,
      operatingMargin: 0.2464,
      netMargin: 0.1323,
      equityReturnStdDev: 0.2637,
      firmValueStdDev: 0.1723
    },
    {
      industry: "Real Estate (Development)",
      numberOfFirms: 14,
      beta: 0.84,
      costOfEquity: 0.0771,
      costOfDebt: 0.0529,
      wacc: 0.0582,
      taxRate: 0.0491,
      debtToCapital: 0.5045,
      grossMargin: 0.3527,
      ebitdaMargin: 0.2495,
      operatingMargin: 0.2153,
      netMargin: 0.0701,
      equityReturnStdDev: 0.521,
      firmValueStdDev: 0.3238
    },
    {
      industry: "Real Estate (General/Diversified)",
      numberOfFirms: 12,
      beta: 0.81,
      costOfEquity: 0.0756,
      costOfDebt: 0.0507,
      wacc: 0.0625,
      taxRate: 0.0465,
      debtToCapital: 0.3488,
      grossMargin: 0.5123,
      ebitdaMargin: 0.2719,
      operatingMargin: 0.2145,
      netMargin: 0.2377,
      equityReturnStdDev: 0.3121,
      firmValueStdDev: 0.2281
    },
    {
      industry: "Real Estate (Operations & Services)",
      numberOfFirms: 54,
      beta: 0.97,
      costOfEquity: 0.0826,
      costOfDebt: 0.0529,
      wacc: 0.0741,
      taxRate: 0.087,
      debtToCapital: 0.1977,
      grossMargin: 0.3221,
      ebitdaMargin: 0.0396,
      operatingMargin: 0.0285,
      netMargin: 0.0119,
      equityReturnStdDev: 0.5056,
      firmValueStdDev: 0.427
    },
    {
      industry: "Recreation",
      numberOfFirms: 49,
      beta: 1.02,
      costOfEquity: 0.0851,
      costOfDebt: 0.0529,
      wacc: 0.0676,
      taxRate: 0.1145,
      debtToCapital: 0.3865,
      grossMargin: 0.3979,
      ebitdaMargin: 0.1664,
      operatingMargin: 0.0969,
      netMargin: -0.0472,
      equityReturnStdDev: 0.4831,
      firmValueStdDev: 0.3399
    },
    {
      industry: "Reinsurance",
      numberOfFirms: 1,
      beta: 0.58,
      costOfEquity: 0.0654,
      costOfDebt: 0.0473,
      wacc: 0.0564,
      taxRate: 0.3036,
      debtToCapital: 0.303,
      grossMargin: 0.1321,
      ebitdaMargin: 0.0596,
      operatingMargin: 0.0721,
      netMargin: 0.0389,
      equityReturnStdDev: 0.1921,
      firmValueStdDev: 0.1469
    },
    {
      industry: "Restaurant/Dining",
      numberOfFirms: 64,
      beta: 0.92,
      costOfEquity: 0.0807,
      costOfDebt: 0.0507,
      wacc: 0.0716,
      taxRate: 0.0992,
      debtToCapital: 0.214,
      grossMargin: 0.3224,
      ebitdaMargin: 0.1947,
      operatingMargin: 0.1579,
      netMargin: 0.0937,
      equityReturnStdDev: 0.4115,
      firmValueStdDev: 0.3424
    },
    {
      industry: "Retail (Automotive)",
      numberOfFirms: 34,
      beta: 0.94,
      costOfEquity: 0.0812,
      costOfDebt: 0.0507,
      wacc: 0.0678,
      taxRate: 0.1077,
      debtToCapital: 0.312,
      grossMargin: 0.2196,
      ebitdaMargin: 0.0724,
      operatingMargin: 0.0624,
      netMargin: 0.0336,
      equityReturnStdDev: 0.4458,
      firmValueStdDev: 0.338
    },
    {
      industry: "Retail (Building Supply)",
      numberOfFirms: 14,
      beta: 1.54,
      costOfEquity: 0.108,
      costOfDebt: 0.0529,
      wacc: 0.0951,
      taxRate: 0.1184,
      debtToCapital: 0.1889,
      grossMargin: 0.3422,
      ebitdaMargin: 0.1421,
      operatingMargin: 0.1194,
      netMargin: 0.0784,
      equityReturnStdDev: 0.4588,
      firmValueStdDev: 0.3907
    },
    {
      industry: "Retail (Distributors)",
      numberOfFirms: 62,
      beta: 0.95,
      costOfEquity: 0.0818,
      costOfDebt: 0.0507,
      wacc: 0.0722,
      taxRate: 0.1459,
      debtToCapital: 0.2202,
      grossMargin: 0.3057,
      ebitdaMargin: 0.1137,
      operatingMargin: 0.101,
      netMargin: 0.0605,
      equityReturnStdDev: 0.3929,
      firmValueStdDev: 0.3251
    },
    {
      industry: "Retail (General)",
      numberOfFirms: 23,
      beta: 0.81,
      costOfEquity: 0.0754,
      costOfDebt: 0.0507,
      wacc: 0.0727,
      taxRate: 0.191,
      debtToCapital: 0.0736,
      grossMargin: 0.3318,
      ebitdaMargin: 0.1011,
      operatingMargin: 0.068,
      netMargin: 0.0561,
      equityReturnStdDev: 0.4334,
      firmValueStdDev: 0.4081
    },
    {
      industry: "Retail (Grocery and Food)",
      numberOfFirms: 15,
      beta: 1.12,
      costOfEquity: 0.0894,
      costOfDebt: 0.0529,
      wacc: 0.0724,
      taxRate: 0.1222,
      debtToCapital: 0.3419,
      grossMargin: 0.2631,
      ebitdaMargin: 0.054,
      operatingMargin: 0.0229,
      netMargin: 0.0132,
      equityReturnStdDev: 0.4942,
      firmValueStdDev: 0.3638
    },
    {
      industry: "Retail (REITs)",
      numberOfFirms: 26,
      beta: 0.62,
      costOfEquity: 0.0672,
      costOfDebt: 0.0473,
      wacc: 0.0557,
      taxRate: 0.016,
      debtToCapital: 0.3607,
      grossMargin: 0.7861,
      ebitdaMargin: 0.6717,
      operatingMargin: 0.4025,
      netMargin: 0.23,
      equityReturnStdDev: 0.1877,
      firmValueStdDev: 0.1356
    },
    {
      industry: "Retail (Special Lines)",
      numberOfFirms: 94,
      beta: 1.09,
      costOfEquity: 0.0881,
      costOfDebt: 0.0529,
      wacc: 0.0801,
      taxRate: 0.1007,
      debtToCapital: 0.165,
      grossMargin: 0.353,
      ebitdaMargin: 0.0985,
      operatingMargin: 0.0773,
      netMargin: 0.0519,
      equityReturnStdDev: 0.5325,
      firmValueStdDev: 0.4632
    },
    {
      industry: "Rubber& Tires",
      numberOfFirms: 3,
      beta: 0.53,
      costOfEquity: 0.0631,
      costOfDebt: 0.0529,
      wacc: 0.0448,
      taxRate: 0,
      debtToCapital: 0.7819,
      grossMargin: 0.1799,
      ebitdaMargin: 0.0873,
      operatingMargin: 0.0224,
      netMargin: -0.0949,
      equityReturnStdDev: 0.5077,
      firmValueStdDev: 0.2346
    },
    {
      industry: "Semiconductor",
      numberOfFirms: 66,
      beta: 1.52,
      costOfEquity: 0.1072,
      costOfDebt: 0.0529,
      wacc: 0.1055,
      taxRate: 0.0511,
      debtToCapital: 0.0253,
      grossMargin: 0.5897,
      ebitdaMargin: 0.3677,
      operatingMargin: 0.3533,
      netMargin: 0.3045,
      equityReturnStdDev: 0.5583,
      firmValueStdDev: 0.547
    },
    {
      industry: "Semiconductor Equip",
      numberOfFirms: 31,
      beta: 1.4,
      costOfEquity: 0.1018,
      costOfDebt: 0.0529,
      wacc: 0.0989,
      taxRate: 0.0996,
      debtToCapital: 0.0464,
      grossMargin: 0.4632,
      ebitdaMargin: 0.2906,
      operatingMargin: 0.2617,
      netMargin: 0.2132,
      equityReturnStdDev: 0.5008,
      firmValueStdDev: 0.4823
    },
    {
      industry: "Shipbuilding & Marine",
      numberOfFirms: 8,
      beta: 0.75,
      costOfEquity: 0.0731,
      costOfDebt: 0.0529,
      wacc: 0.0669,
      taxRate: 0.0526,
      debtToCapital: 0.184,
      grossMargin: 0.2708,
      ebitdaMargin: 0.2041,
      operatingMargin: 0.126,
      netMargin: 0.0948,
      equityReturnStdDev: 0.5009,
      firmValueStdDev: 0.4283
    },
    {
      industry: "Shoe",
      numberOfFirms: 11,
      beta: 1.02,
      costOfEquity: 0.0849,
      costOfDebt: 0.0529,
      wacc: 0.0801,
      taxRate: 0.1186,
      debtToCapital: 0.1067,
      grossMargin: 0.4388,
      ebitdaMargin: 0.1187,
      operatingMargin: 0.0903,
      netMargin: 0.0627,
      equityReturnStdDev: 0.5008,
      firmValueStdDev: 0.4585
    },
    {
      industry: "Software (Entertainment)",
      numberOfFirms: 77,
      beta: 1.03,
      costOfEquity: 0.0854,
      costOfDebt: 0.0529,
      wacc: 0.0844,
      taxRate: 0.0529,
      debtToCapital: 0.02,
      grossMargin: 0.6645,
      ebitdaMargin: 0.349,
      operatingMargin: 0.3385,
      netMargin: 0.2993,
      equityReturnStdDev: 0.5706,
      firmValueStdDev: 0.5615
    },
    {
      industry: "Software (Internet)",
      numberOfFirms: 29,
      beta: 1.69,
      costOfEquity: 0.1148,
      costOfDebt: 0.0529,
      wacc: 0.1066,
      taxRate: 0.0305,
      debtToCapital: 0.1095,
      grossMargin: 0.6258,
      ebitdaMargin: 0.0952,
      operatingMargin: 0.0369,
      netMargin: -93e-4,
      equityReturnStdDev: 0.5261,
      firmValueStdDev: 0.4804
    },
    {
      industry: "Software (System & Application)",
      numberOfFirms: 309,
      beta: 1.28,
      costOfEquity: 0.0964,
      costOfDebt: 0.0529,
      wacc: 0.0934,
      taxRate: 0.0551,
      debtToCapital: 0.0528,
      grossMargin: 0.7172,
      ebitdaMargin: 0.3593,
      operatingMargin: 0.3298,
      netMargin: 0.2549,
      equityReturnStdDev: 0.5679,
      firmValueStdDev: 0.544
    },
    {
      industry: "Steel",
      numberOfFirms: 19,
      beta: 1.06,
      costOfEquity: 0.0869,
      costOfDebt: 0.0507,
      wacc: 0.0776,
      taxRate: 0.0928,
      debtToCapital: 0.1904,
      grossMargin: 0.1225,
      ebitdaMargin: 0.1058,
      operatingMargin: 0.041,
      netMargin: 0.0193,
      equityReturnStdDev: 0.3851,
      firmValueStdDev: 0.3274
    },
    {
      industry: "Telecom (Wireless)",
      numberOfFirms: 12,
      beta: 0.54,
      costOfEquity: 0.0635,
      costOfDebt: 0.0507,
      wacc: 0.0548,
      taxRate: 0.0402,
      debtToCapital: 0.3419,
      grossMargin: 0.6298,
      ebitdaMargin: 0.3457,
      operatingMargin: 0.2098,
      netMargin: 0.1224,
      equityReturnStdDev: 0.4018,
      firmValueStdDev: 0.2958
    },
    {
      industry: "Telecom. Equipment",
      numberOfFirms: 57,
      beta: 0.92,
      costOfEquity: 0.0807,
      costOfDebt: 0.0529,
      wacc: 0.0772,
      taxRate: 0.0706,
      debtToCapital: 0.0844,
      grossMargin: 0.5814,
      ebitdaMargin: 0.2395,
      operatingMargin: 0.207,
      netMargin: 0.1609,
      equityReturnStdDev: 0.5526,
      firmValueStdDev: 0.5156
    },
    {
      industry: "Telecom. Services",
      numberOfFirms: 39,
      beta: 0.63,
      costOfEquity: 0.0675,
      costOfDebt: 0.0529,
      wacc: 0.0539,
      taxRate: 0.034,
      debtToCapital: 0.49,
      grossMargin: 0.5882,
      ebitdaMargin: 0.347,
      operatingMargin: 0.2047,
      netMargin: 0.142,
      equityReturnStdDev: 0.6029,
      firmValueStdDev: 0.3806
    },
    {
      industry: "Tobacco",
      numberOfFirms: 10,
      beta: 0.79,
      costOfEquity: 0.0749,
      costOfDebt: 0.0602,
      wacc: 0.0694,
      taxRate: 0.1477,
      debtToCapital: 0.1868,
      grossMargin: 0.6431,
      ebitdaMargin: 0.4222,
      operatingMargin: 0.4354,
      netMargin: 0.2665,
      equityReturnStdDev: 0.6596,
      firmValueStdDev: 0.5626
    },
    {
      industry: "Transportation",
      numberOfFirms: 19,
      beta: 0.86,
      costOfEquity: 0.0779,
      costOfDebt: 0.0507,
      wacc: 0.0672,
      taxRate: 0.0854,
      debtToCapital: 0.2671,
      grossMargin: 0.241,
      ebitdaMargin: 0.0983,
      operatingMargin: 0.0757,
      netMargin: 0.0823,
      equityReturnStdDev: 0.3813,
      firmValueStdDev: 0.3019
    },
    {
      industry: "Transportation (Railroads)",
      numberOfFirms: 4,
      beta: 0.98,
      costOfEquity: 0.083,
      costOfDebt: 0.0473,
      wacc: 0.0727,
      taxRate: 0.1698,
      debtToCapital: 0.2175,
      grossMargin: 0.5096,
      ebitdaMargin: 0.4919,
      operatingMargin: 0.3741,
      netMargin: 0.2473,
      equityReturnStdDev: 0.239,
      firmValueStdDev: 0.1982
    },
    {
      industry: "Trucking",
      numberOfFirms: 26,
      beta: 1.01,
      costOfEquity: 0.0846,
      costOfDebt: 0.0507,
      wacc: 0.0752,
      taxRate: 0.126,
      debtToCapital: 0.2015,
      grossMargin: 0.2119,
      ebitdaMargin: 0.1558,
      operatingMargin: 0.0689,
      netMargin: 0.0379,
      equityReturnStdDev: 0.3529,
      firmValueStdDev: 0.297
    },
    {
      industry: "Utility (General)",
      numberOfFirms: 14,
      beta: 0.24,
      costOfEquity: 0.0502,
      costOfDebt: 0.0473,
      wacc: 0.0436,
      taxRate: 0.1277,
      debtToCapital: 0.449,
      grossMargin: 0.4418,
      ebitdaMargin: 0.3492,
      operatingMargin: 0.2349,
      netMargin: 0.1418,
      equityReturnStdDev: 0.1496,
      firmValueStdDev: 0.0987
    },
    {
      industry: "Utility (Water)",
      numberOfFirms: 14,
      beta: 0.41,
      costOfEquity: 0.0579,
      costOfDebt: 0.0473,
      wacc: 0.0493,
      taxRate: 0.1119,
      debtToCapital: 0.3841,
      grossMargin: 0.5897,
      ebitdaMargin: 0.4573,
      operatingMargin: 0.3372,
      netMargin: 0.2116,
      equityReturnStdDev: 0.296,
      firmValueStdDev: 0.2088
    }
  ]
};

// src/engine/damodaran.ts
var DAMODARAN_SNAPSHOT = damodaran_jan_2026_default;
function findDamodaranIndustry(query) {
  const q = query.trim().toLowerCase();
  if (!q) return void 0;
  const exact = DAMODARAN_SNAPSHOT.industries.find(
    (i) => i.industry.toLowerCase() === q
  );
  if (exact) return exact;
  return DAMODARAN_SNAPSHOT.industries.find(
    (i) => i.industry.toLowerCase().includes(q)
  );
}
function buildDamodaranDefaults(industryQuery) {
  const rec = findDamodaranIndustry(industryQuery) ?? findDamodaranIndustry("Software (System & Application)") ?? DAMODARAN_SNAPSHOT.industries[0];
  const wacc = rec.wacc ?? 0.085;
  const ebitdaMargin = rec.ebitdaMargin !== null && rec.ebitdaMargin > 0.02 ? rec.ebitdaMargin : 0.22;
  const operatingMargin = rec.operatingMargin !== null && rec.operatingMargin > 0.01 ? rec.operatingMargin : Math.max(0.08, ebitdaMargin * 0.78);
  const taxRate = rec.taxRate !== null && rec.taxRate >= 0.05 && rec.taxRate <= 0.35 ? rec.taxRate : 0.21;
  const costOfDebt = rec.costOfDebt ?? 0.055;
  const firmStd = rec.firmValueStdDev ?? 0.4;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const waccStdDev = Number(clamp(4e-3 + firmStd * 0.01, 6e-3, 0.0125).toFixed(4));
  const ebitdaMarginStdDev = Number(
    clamp(firmStd * 0.055, 0.015, 0.045).toFixed(4)
  );
  const revenueCagrStdDev = Number(
    clamp(firmStd * 0.07, 0.02, 0.055).toFixed(4)
  );
  const firmCountText = rec.numberOfFirms ? `${rec.numberOfFirms} firms` : "US sample";
  return {
    industry: rec.industry,
    wacc,
    waccStdDev,
    ebitdaMargin,
    ebitdaMarginStdDev,
    operatingMargin,
    taxRate,
    costOfDebt,
    firmValueStdDev: firmStd,
    revenueCagrStdDev,
    citationWacc: `Damodaran Jan 2026 wacc.html (${rec.industry}, ${firmCountText})`,
    citationMargin: `Damodaran Jan 2026 margin.html (${rec.industry}, ${firmCountText})`,
    citationVolatility: `Damodaran Jan 2026 optvar.html (${rec.industry}, firm std dev ${(firmStd * 100).toFixed(1)}%)`
  };
}

// src/engine/drivers.ts
var DEFAULT_DILIGENCE_IMPACT_RULES = {
  low: 1.25,
  medium: 1.5,
  high: 2,
  staleWideningEnabled: true,
  staleWideningFactor: 1.15
};
var DILIGENCE_MULTIPLIERS = {
  verified: 1,
  in_progress: DEFAULT_DILIGENCE_IMPACT_RULES.low,
  overdue: DEFAULT_DILIGENCE_IMPACT_RULES.medium,
  flagged: DEFAULT_DILIGENCE_IMPACT_RULES.high
};

// src/engine/cases/adnoc-covestro.json
var adnoc_covestro_default = {
  id: "deal-adnoc-cov",
  code: "ADNOC-COV",
  title: "ADNOC (XRG) / Covestro (EUR)",
  sector: "Chemical (Diversified)",
  region: "Middle East & Europe",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2024-10-01",
  closedDate: "Closed 2025-12",
  whatHappenedNext: {
    outcomeCategory: "closed_remedied",
    outcomeLabel: "Closed (EU FSR)",
    dateLabel: "Closed Dec 2025",
    summary: "Reached 91.3% shareholder acceptance by December 2024 and closed in December 2025 after European Commission Foreign Subsidies Regulation (FSR) review and commitments.",
    sourceUrl: "https://www.covestro.com/en/investors",
    sourceLabel: "Covestro AG Annual Report & Takeover Disclosures",
    backtestAlignment: "early_to_call",
    backtestNote: "Point-in-time gate depended heavily on cyclical European chemical margin recovery from 2023 trough (7.5%); multi-year industrial returns remain early to measure."
  },
  dealDescription: "Cross-border voluntary public takeover by Abu Dhabi's ADNOC (XRG) at \u20AC62.00/share (~\u20AC11.7B equity + ~\u20AC3.0B net debt = ~\u20AC14.7B EV, plus \u20AC1.17B capital increase). Illustrative case built from Oct 1, 2024 Investment Agreement and Covestro FY2023 Annual Report (\u20AC14,377M sales, \u20AC1,080M EBITDA). Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "ADNOC International / Covestro Investment Agreement",
      date: "2024-10-01",
      facts: "\u20AC62.00/share cash takeover offer (~\u20AC11.7B equity value, ~\u20AC14.7B enterprise value including ~\u20AC3B debt) plus \u20AC1.17B capital increase."
    },
    {
      document: "Covestro AG Annual Report 2023",
      date: "2024-02-29",
      facts: "FY2023 group sales \u20AC14,377M; EBITDA \u20AC1,080M (7.5% cyclical trough margin); European energy cost headwinds."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "\u20AC",
    industryName: "Chemical (Diversified)",
    currentPrice: 62,
    sharesOutstandingM: 188.7,
    equityPurchasePriceM: 11700,
    netDebtAssumedM: 3e3,
    netDebtM: 3e3,
    transactionFeesM: 200,
    baseRevenueM: 14377,
    forecastYears: 5,
    baseFxRate: 1,
    currencyPair: "EUR",
    reportingCurrency: "EUR",
    localCurrency: "EUR",
    runRateCostSynergiesM: 400,
    runRateRevenueSynergiesM: 0,
    synergyPhaseIn: [0.2, 0.5, 0.85, 1, 1],
    costToAchieveM: 350,
    taxRate: 0.25,
    daPctOfRevenue: 0.06,
    capexPctOfRevenue: 0.055,
    nwcPctOfDeltaRevenue: 0.04,
    hurdleRiskPremium: 5e-3,
    initialEbitdaMargin: 0.075,
    marginRampYears: 4
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "5Y Specialty Polymers Revenue CAGR",
      kind: "operating",
      unit: "percent",
      baseValue: 0.04,
      downsideValue: -0.02,
      upsideValue: 0.09,
      minValue: -0.1,
      maxValue: 0.16,
      tooltip: "Polycarbonate and polyurethane volume/price recovery from Covestro's \u20AC14,377M FY2023 base.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Covestro AG Annual Report 2023: Group sales \u20AC14,377M"
      }
    },
    {
      key: "ebitda_margin",
      label: "Mid-Cycle Chemicals EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.135,
      downsideValue: 0.075,
      upsideValue: 0.18,
      minValue: 0.04,
      maxValue: 0.25,
      tooltip: "Analyst mid-cycle margin estimate (13.5%) by Year 4, ramping from Covestro's FY2023 trough of 7.5% (\u20AC1,080M).",
      source: {
        kind: "analyst",
        label: "Analyst estimate",
        citation: "Covestro FY2023 Annual Report reported 7.5% EBITDA margin (\u20AC1,080M); 13.5% mid-cycle recovery is an analyst estimate"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0825,
      downsideValue: 0.1,
      upsideValue: 0.07,
      minValue: 0.055,
      maxValue: 0.14,
      tooltip: "Point-in-time Oct 2024 Chemical (Diversified) industry WACC (Damodaran Jan 2024).",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2024",
        citation: "NYU Stern Jan 2024 wacc.html: Chemical (Diversified) WACC 8.25%"
      }
    },
    {
      key: "synergy_realization",
      label: "Feedstock & Cost Program Realization",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.55,
      upsideValue: 1.25,
      minValue: 0.2,
      maxValue: 1.5,
      tooltip: "Execution of Covestro's STRONG \u20AC400M annual efficiency program and global feedstock integration.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Covestro STRONG transformation program targeting \u20AC400M annual savings by 2028"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.02,
      downsideValue: 0.01,
      upsideValue: 0.028,
      minValue: 5e-3,
      maxValue: 0.035,
      tooltip: "European industrial nominal growth assumption.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term European industrial nominal growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.55,
      rationale: "Chemical plant utilization directly drives contribution margins above fixed energy and overhead costs."
    },
    {
      fromKey: "wacc",
      toKey: "rev_cagr",
      rho: -0.25,
      rationale: "Higher European financing costs slow construction and automotive polymer demand."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "synergy_realization",
      summary: "Review European Commission Foreign Subsidies Regulation (FSR) filing and German site guarantees",
      initialState: "in_progress",
      impactLevel: "medium",
      isCritical: false
    }
  ]
};

// src/engine/cases/adobe-figma.json
var adobe_figma_default = {
  id: "deal-adbe-figma",
  code: "ADBE-FIGMA",
  title: "Adobe / Figma",
  sector: "Software (System & Application)",
  region: "North America",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2022-09-15",
  closedDate: "Terminated 2023-12-18",
  whatHappenedNext: {
    outcomeCategory: "blocked_or_terminated",
    outcomeLabel: "Terminated (antitrust)",
    dateLabel: "Terminated Dec 2023",
    summary: "Mutually terminated December 18, 2023 after UK CMA and European Commission antitrust objections over overlap with Adobe XD and Photoshop/Illustrator. Adobe paid Figma a $1.0B cash reverse termination fee.",
    sourceUrl: "https://www.sec.gov/edgar/browse/?CIK=0000796343",
    sourceLabel: "Adobe Inc. Form 8-K (SEC EDGAR)",
    backtestAlignment: "hit_blocked",
    backtestNote: "Point-in-time gate blocked on both 50x ARR valuation math and the critical UK CMA / EC horizontal antitrust diligence blocker."
  },
  dealDescription: "Proposed cash-and-stock acquisition at ~$20.0B (~50x Figma's ~$400M 2022 ARR) with $1.0B reverse termination fee. Illustrative case built from Adobe September 15, 2022 Form 8-K and investor presentation. Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Adobe / Figma Merger Agreement & Form 8-K",
      date: "2022-09-15",
      facts: "~$20.0B cash-and-stock consideration (~50/50 split); ~$400M Figma 2022 ARR (~90% gross margin, >150% net dollar retention); $1.0B reverse termination fee."
    },
    {
      document: "Adobe Form 8-K Termination Filing",
      date: "2023-12-18",
      facts: "Mutual termination after UK CMA provisional findings and EC Statement of Objections; $1.0B cash fee paid to Figma."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: false,
    currencySymbol: "$",
    industryName: "Software (System & Application)",
    currentPrice: 0,
    sharesOutstandingM: 1,
    equityPurchasePriceM: 2e4,
    netDebtAssumedM: -300,
    netDebtM: -300,
    transactionFeesM: 250,
    baseRevenueM: 400,
    forecastYears: 7,
    baseFxRate: 1,
    currencyPair: "DOMESTIC",
    reportingCurrency: "USD",
    localCurrency: "USD",
    runRateCostSynergiesM: 150,
    runRateRevenueSynergiesM: 600,
    synergyPhaseIn: [0.15, 0.4, 0.7, 0.9, 1, 1, 1],
    costToAchieveM: 300,
    taxRate: 0.21,
    daPctOfRevenue: 0.03,
    capexPctOfRevenue: 0.03,
    nwcPctOfDeltaRevenue: 0,
    hurdleRiskPremium: 5e-3,
    initialEbitdaMargin: 0.05,
    marginRampYears: 5
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "7Y ARR & Revenue Growth (CAGR)",
      kind: "operating",
      unit: "percent",
      baseValue: 0.32,
      downsideValue: 0.18,
      upsideValue: 0.44,
      minValue: 0.05,
      maxValue: 0.6,
      tooltip: "Hyper-growth SaaS trajectory from ~$400M 2022 ARR disclosed in Adobe's Sep 15, 2022 investor presentation.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Adobe Sep 15, 2022 Form 8-K / presentation: Figma expected to surpass $400M ARR in 2022"
      }
    },
    {
      key: "ebitda_margin",
      label: "Mature SaaS EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.35,
      downsideValue: 0.24,
      upsideValue: 0.44,
      minValue: 0.1,
      maxValue: 0.55,
      tooltip: "Steady-state SaaS EBITDA margin reached by Year 5, ramping from near-breakeven cash flow (~5%) in 2022.",
      source: {
        kind: "analyst",
        label: "Analyst estimate",
        citation: "Adobe disclosed ~90% gross margin and positive operating cash flow; 35% mature margin is an analyst estimate"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0905,
      downsideValue: 0.11,
      upsideValue: 0.078,
      minValue: 0.06,
      maxValue: 0.16,
      tooltip: "Point-in-time Sep 2022 Software WACC: Damodaran Jan 2022 6.87% + 218 bps 10Y Treasury rise (1.51% to 3.69%).",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2022",
        citation: "NYU Stern Jan 2022 Software WACC 6.87% + 218 bps Treasury shift to Sep 15, 2022 (FRED DGS10 = 3.69%)"
      }
    },
    {
      key: "synergy_realization",
      label: "Creative Cloud Cross-Sell Synergy",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.5,
      upsideValue: 1.3,
      minValue: 0,
      maxValue: 1.6,
      tooltip: "Distribution synergy bringing Figma into Adobe Creative Cloud enterprise agreements.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Illustrative cross-sell synergy schedule; not quantified in Adobe's 8-K"
      }
    },
    {
      key: "customer_retention",
      label: "Antitrust Clearance & Product Overlap Factor",
      kind: "binary_catalyst",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.8,
      upsideValue: 1.05,
      minValue: 0.5,
      maxValue: 1.1,
      tooltip: "Risk of UK CMA, European Commission, or US DOJ antitrust divestiture or deal block.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Horizontal product-design overlap with Adobe XD and Creative Cloud"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.03,
      downsideValue: 0.02,
      upsideValue: 0.035,
      minValue: 0.01,
      maxValue: 0.04,
      tooltip: "Long-term nominal GDP growth assumption.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term nominal GDP growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.4,
      rationale: "High gross-margin SaaS scales EBITDA margins rapidly as ARR grows."
    },
    {
      fromKey: "wacc",
      toKey: "rev_cagr",
      rho: -0.3,
      rationale: "Higher rates compress enterprise software budgets and seat expansion."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "customer_retention",
      summary: "Assess UK CMA and EC Phase 2 antitrust risk on Adobe XD / Figma design overlap",
      initialState: "flagged",
      impactLevel: "high",
      isCritical: true
    }
  ]
};

// src/engine/cases/amazon-irobot.json
var amazon_irobot_default = {
  id: "deal-amzn-irbt",
  code: "AMZN-IRBT",
  title: "Amazon / iRobot",
  sector: "Electronics (Consumer & Office)",
  region: "North America",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2022-08-05",
  closedDate: "Terminated 2024-01-29",
  whatHappenedNext: {
    outcomeCategory: "blocked_or_terminated",
    outcomeLabel: "Terminated (EU antitrust)",
    dateLabel: "Terminated Jan 2024",
    summary: "Price was cut from $61.00 to $51.75/share in July 2023 as iRobot took on debt amid falling sales; mutually terminated January 29, 2024 after European Commission antitrust objections. Amazon paid a $94M termination fee and iRobot cut 31% of staff.",
    sourceUrl: "https://www.sec.gov/edgar/browse/?CIK=0001159167",
    sourceLabel: "iRobot Corp. Form 10-K & 8-K (SEC EDGAR)",
    backtestAlignment: "hit_blocked",
    backtestNote: "Point-in-time gate blocked on thin hardware margins, intense Chinese robot-vacuum competition, and the critical European Commission self-preferencing diligence blocker."
  },
  dealDescription: "Proposed all-cash acquisition at $61.00/share (~$1.7B enterprise value incl. net debt) announced August 5, 2022. Illustrative case built from Aug 5, 2022 Form 8-K and iRobot FY2021 Form 10-K ($1,565M revenue, $38.3M non-GAAP operating income). Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Amazon / iRobot Merger Agreement & Form 8-K",
      date: "2022-08-05",
      facts: "$61.00/share all-cash (~$1.7B transaction value incl. net debt); subsequently amended to $51.75/share (Jul 2023) and terminated Jan 29, 2024 ($94M fee)."
    },
    {
      document: "iRobot Corp. FY2021 Form 10-K",
      date: "2022-02-17",
      facts: "FY2021 revenue $1,565M; Non-GAAP operating income $38.3M (~2.4% margin; ~$78M EBITDA / ~5.0% margin); rising tariff and retail competition pressures."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Electronics (Consumer & Office)",
    currentPrice: 61,
    sharesOutstandingM: 27.1,
    equityPurchasePriceM: 1650,
    netDebtAssumedM: 50,
    netDebtM: 50,
    transactionFeesM: 40,
    baseRevenueM: 1565,
    forecastYears: 5,
    baseFxRate: 1,
    currencyPair: "DOMESTIC",
    reportingCurrency: "USD",
    localCurrency: "USD",
    runRateCostSynergiesM: 60,
    runRateRevenueSynergiesM: 100,
    synergyPhaseIn: [0.2, 0.5, 0.85, 1, 1],
    costToAchieveM: 50,
    taxRate: 0.21,
    daPctOfRevenue: 0.025,
    capexPctOfRevenue: 0.022,
    nwcPctOfDeltaRevenue: 0.08,
    hurdleRiskPremium: 5e-3
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "5Y Consumer Robotics Revenue CAGR",
      kind: "operating",
      unit: "percent",
      baseValue: 0.04,
      downsideValue: -0.06,
      upsideValue: 0.12,
      minValue: -0.2,
      maxValue: 0.22,
      tooltip: "Roomba hardware & connected-home growth from $1,565M FY2021 base amid low-cost competitor pressure.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "iRobot FY2021 Form 10-K: FY2021 revenue $1,565M"
      }
    },
    {
      key: "ebitda_margin",
      label: "Consumer Hardware EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.06,
      downsideValue: 0.015,
      upsideValue: 0.11,
      minValue: 0.01,
      maxValue: 0.18,
      tooltip: "Thin consumer-electronics EBITDA margin anchored near iRobot's FY2021 ~5% cash EBITDA ($38.3M Non-GAAP EBIT + D&A).",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "iRobot FY2021 Form 10-K: Non-GAAP operating income $38.3M (2.4%) on $1,565M revenue"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0842,
      downsideValue: 0.105,
      upsideValue: 0.072,
      minValue: 0.055,
      maxValue: 0.15,
      tooltip: "Point-in-time Aug 2022 Electronics (Consumer & Office) WACC (Damodaran Jan 2022 adjusted for Aug 2022 Treasury rate).",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2022",
        citation: "NYU Stern Jan 2022 Electronics (Consumer & Office) WACC adjusted to Aug 5, 2022 Treasury yield (FRED DGS10 = 2.83%)"
      }
    },
    {
      key: "customer_retention",
      label: "EU Marketplace Antitrust & Retail Access",
      kind: "binary_catalyst",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.8,
      upsideValue: 1.05,
      minValue: 0.55,
      maxValue: 1.1,
      tooltip: "European Commission Phase 2 antitrust risk over Amazon marketplace self-preferencing of Roomba over rival vacuums.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Models European Commission vertical marketplace competition risk"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.02,
      downsideValue: 0.01,
      upsideValue: 0.03,
      minValue: 5e-3,
      maxValue: 0.035,
      tooltip: "Long-term consumer hardware growth rate.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term consumer hardware growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.55,
      rationale: "Hardware volume declines force promotional discounting and compress margins."
    },
    {
      fromKey: "wacc",
      toKey: "rev_cagr",
      rho: -0.3,
      rationale: "Higher rates dampen discretionary consumer electronics demand."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "customer_retention",
      summary: "Evaluate European Commission Phase 2 antitrust risk on Amazon marketplace self-preferencing",
      initialState: "flagged",
      impactLevel: "high",
      isCritical: true
    }
  ]
};

// src/engine/cases/broadcom-vmware.json
var broadcom_vmware_default = {
  id: "deal-avgo-vmw",
  code: "AVGO-VMW",
  title: "Broadcom / VMware",
  sector: "Software (System & Application)",
  region: "North America",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2022-05-26",
  closedDate: "2023-11-22",
  whatHappenedNext: {
    outcomeCategory: "closed_value_created",
    outcomeLabel: "Closed (value created)",
    dateLabel: "Closed Nov 2023",
    summary: "Closed November 22, 2023 after EU, UK, and China SAMR clearances. Broadcom's Infrastructure Software segment crossed its $8.5B EBITDA target ahead of the 3-year schedule via VMware Cloud Foundation subscription bundling and cost consolidation.",
    sourceUrl: "https://www.sec.gov/edgar/browse/?CIK=0001730168",
    sourceLabel: "Broadcom Inc. Form 10-K (SEC EDGAR)",
    backtestAlignment: "hit_cleared",
    backtestNote: "Point-in-time gate cleared at announcement (90% chance of positive NPV); post-close EBITDA exceeded target."
  },
  dealDescription: "Cash-and-stock acquisition at $142.50 cash or 0.2520 Broadcom shares (~$61.0B equity plus ~$8.0B VMware net debt assumed = ~$69.0B EV). Broadcom publicly targeted ~$8.5B of pro forma EBITDA within three years. Illustrative case built from May 26, 2022 announcement and VMware FY2022 Form 10-K. Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Broadcom / VMware Merger Announcement & Form 8-K",
      date: "2022-05-26",
      facts: "$142.50 cash or 0.2520 AVGO shares (~$61B equity + ~$8B VMware net debt assumed); ~$8.5B pro forma EBITDA target within 3 years."
    },
    {
      document: "VMware FY2022 Form 10-K",
      date: "2022-03-24",
      facts: "FY2022 revenue $12,851M; operating income $2,389M; subscription & SaaS transition underway."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Software (System & Application)",
    currentPrice: 142.5,
    sharesOutstandingM: 428.1,
    equityPurchasePriceM: 61e3,
    netDebtAssumedM: 8e3,
    netDebtM: 8e3,
    transactionFeesM: 400,
    baseRevenueM: 12851,
    forecastYears: 5,
    baseFxRate: 1,
    currencyPair: "DOMESTIC",
    reportingCurrency: "USD",
    localCurrency: "USD",
    runRateCostSynergiesM: 3400,
    runRateRevenueSynergiesM: 400,
    synergyPhaseIn: [0.3, 0.65, 1, 1, 1],
    costToAchieveM: 1300,
    taxRate: 0.16,
    daPctOfRevenue: 0.0864,
    capexPctOfRevenue: 0.0296,
    nwcPctOfDeltaRevenue: 0.02,
    hurdleRiskPremium: 0
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "5Y Revenue Growth (CAGR)",
      kind: "operating",
      unit: "percent",
      baseValue: 0.065,
      downsideValue: 0.02,
      upsideValue: 0.11,
      minValue: -0.08,
      maxValue: 0.22,
      tooltip: "VMware enterprise infrastructure and VCF subscription transition growth from $12,851M FY2022 base.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "VMware FY2022 Form 10-K: FY2022 revenue $12,851M (+9% YoY)"
      }
    },
    {
      key: "ebitda_margin",
      label: "Standalone EBITDA Margin (GAAP)",
      kind: "operating",
      unit: "percent",
      baseValue: 0.2723,
      downsideValue: 0.22,
      upsideValue: 0.32,
      minValue: 0.15,
      maxValue: 0.45,
      tooltip: "VMware FY2022 GAAP EBITDA margin of 27.2% ($2,389M GAAP operating income + $1,110M D&A = $3,499M on $12,851M revenue). Treats $1,533M stock-based compensation as a real economic expense per Koller/Damodaran.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "VMware FY2022 Form 10-K: Revenue $12,851M, GAAP operating income $2,389M (18.6%), D&A $1,110M (8.64%), SBC $1,533M, Capex $380M (2.96%)"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0811,
      downsideValue: 0.098,
      upsideValue: 0.07,
      minValue: 0.055,
      maxValue: 0.15,
      tooltip: "Point-in-time May 2022 Software (System & Application) WACC: Damodaran Jan 2022 6.87% adjusted +124 bps for 10Y US Treasury move from 1.51% (Jan 2022) to 2.75% (May 26, 2022).",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2022",
        citation: "NYU Stern Jan 2022 Software (System & Application) WACC 6.87% + 124 bps Treasury shift to May 26, 2022 (FRED DGS10 = 2.75%)"
      }
    },
    {
      key: "synergy_realization",
      label: "Synergy Plan Toward $8.5B EBITDA Target",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.65,
      upsideValue: 1.15,
      minValue: 0.2,
      maxValue: 1.35,
      tooltip: "Share of Broadcom's targeted ~$3.4B annual operating cost savings and $400M revenue synergies toward its $8.5B Year-3 pro forma EBITDA target.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Broadcom May 26, 2022 announcement: ~$8.5B pro forma EBITDA target within 3 years (cash cost savings phase-in is an assumption)"
      }
    },
    {
      key: "customer_retention",
      label: "Enterprise Subscription Renewal Rate",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.88,
      upsideValue: 1.05,
      minValue: 0.7,
      maxValue: 1.1,
      tooltip: "Enterprise customer retention through perpetual-to-subscription VCF bundle transition.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Models customer churn sensitivity during licensing transition"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.025,
      downsideValue: 0.015,
      upsideValue: 0.032,
      minValue: 0.01,
      maxValue: 0.04,
      tooltip: "Perpetual post-forecast cash flow growth rate.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term nominal GDP growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.35,
      rationale: "Subscription software operating leverage raises margins as top-line scales."
    },
    {
      fromKey: "customer_retention",
      toKey: "synergy_realization",
      rho: 0.3,
      rationale: "Aggressive pricing/cost rationalization must balance enterprise renewal rates."
    },
    {
      fromKey: "wacc",
      toKey: "rev_cagr",
      rho: -0.25,
      rationale: "Higher enterprise financing costs slow IT infrastructure spending."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "synergy_realization",
      summary: "Audit Year-3 $8.5B pro forma EBITDA bridge (SG&A consolidation and R&D focus)",
      initialState: "verified",
      impactLevel: "low",
      isCritical: false
    },
    {
      nodeKey: "customer_retention",
      summary: "Assess top-500 enterprise renewal risk on perpetual-to-subscription shift",
      initialState: "verified",
      impactLevel: "high",
      isCritical: true
    }
  ]
};

// src/engine/cases/cisco-splunk.json
var cisco_splunk_default = {
  id: "deal-csco-splk",
  code: "CSCO-SPLK",
  title: "Cisco / Splunk",
  sector: "Software (System & Application)",
  region: "North America",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2023-09-21",
  closedDate: "2024-03-18",
  whatHappenedNext: {
    outcomeCategory: "closed_value_created",
    outcomeLabel: "Closed (on schedule)",
    dateLabel: "Closed Mar 2024",
    summary: "Won unconditional US and European Commission clearances and closed March 18, 2024 ahead of schedule, adding >$4.2B in ARR and accelerating Cisco's recurring security and observability software mix.",
    sourceUrl: "https://www.sec.gov/edgar/browse/?CIK=0000858877",
    sourceLabel: "Cisco Systems Form 10-K (SEC EDGAR)",
    backtestAlignment: "false_alarm",
    backtestNote: "Point-in-time announcement gate was cautious on Splunk's GAAP operating loss ramp vs $30B EV; integration closed cleanly and added >$4B ARR."
  },
  dealDescription: "All-cash acquisition at $157.00/share (~$28.0B equity + ~$1.87B Splunk net debt + $250M fees = ~$30.1B EV). Illustrative case built from Cisco September 21, 2023 announcement and Splunk FY2023 Form 10-K ($3,654M revenue, $427M FCF). Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Cisco / Splunk Merger Announcement & Form 8-K",
      date: "2023-09-21",
      facts: "$157.00/share all-cash (~$28B equity); expected to be cash-flow positive and gross-margin accretive in Year 1 post-close."
    },
    {
      document: "Splunk FY2023 Form 10-K (ended Jan 31, 2023)",
      date: "2023-03-23",
      facts: "Total revenue $3,654M (+37% YoY); GAAP operating loss -$234.6M; operating cash flow $450M; FCF $427M; cash & ST investments $2,007M vs total debt $3,875M."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Software (System & Application)",
    currentPrice: 157,
    sharesOutstandingM: 178.3,
    equityPurchasePriceM: 28e3,
    netDebtAssumedM: 1868,
    netDebtM: 1868,
    transactionFeesM: 250,
    baseRevenueM: 3654,
    forecastYears: 5,
    baseFxRate: 1,
    currencyPair: "DOMESTIC",
    reportingCurrency: "USD",
    localCurrency: "USD",
    runRateCostSynergiesM: 450,
    runRateRevenueSynergiesM: 500,
    synergyPhaseIn: [0.25, 0.6, 0.9, 1, 1],
    costToAchieveM: 400,
    taxRate: 0.19,
    daPctOfRevenue: 0.035,
    capexPctOfRevenue: 0.01,
    nwcPctOfDeltaRevenue: 0,
    hurdleRiskPremium: 0,
    initialEbitdaMargin: 0.12,
    marginRampYears: 3
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "5Y Security & Observability CAGR",
      kind: "operating",
      unit: "percent",
      baseValue: 0.14,
      downsideValue: 0.07,
      upsideValue: 0.21,
      minValue: -0.05,
      maxValue: 0.32,
      tooltip: "Splunk cloud migration and security ARR growth from $3,654M FY2023 Form 10-K revenue base.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Splunk FY2023 Form 10-K: Total revenue $3,654M (+37% YoY)"
      }
    },
    {
      key: "ebitda_margin",
      label: "Steady-State Software EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.3,
      downsideValue: 0.22,
      upsideValue: 0.37,
      minValue: 0.1,
      maxValue: 0.48,
      tooltip: "Target software operating margin by Year 3, ramping from Splunk's FY2023 ~12% FCF/cash-EBITDA base.",
      source: {
        kind: "analyst",
        label: "Analyst estimate",
        citation: "Splunk FY2023 Form 10-K FCF $427M (11.7%) and GAAP operating loss -$235M; 30% steady-state margin is an analyst estimate"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0954,
      downsideValue: 0.112,
      upsideValue: 0.082,
      minValue: 0.06,
      maxValue: 0.15,
      tooltip: "Point-in-time Sep 2023 Software WACC: Damodaran Jan 2023 9.12% + 42 bps 10Y Treasury shift to Sep 21, 2023.",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2023",
        citation: "NYU Stern Jan 2023 Software (System & Application) WACC adjusted to Sep 21, 2023 Treasury yield (FRED DGS10 = 4.49%)"
      }
    },
    {
      key: "synergy_realization",
      label: "Go-to-Market & G&A Synergy Realization",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.65,
      upsideValue: 1.25,
      minValue: 0.2,
      maxValue: 1.4,
      tooltip: "Realization of G&A consolidation and Cisco enterprise security channel cross-sell.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Illustrative synergy schedule ($450M cost, $500M revenue); not quantified in filing"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.03,
      downsideValue: 0.02,
      upsideValue: 0.035,
      minValue: 0.01,
      maxValue: 0.04,
      tooltip: "Long-term nominal GDP growth assumption.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term nominal GDP growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.4,
      rationale: "Cloud SIEM/observability subscriptions expand operating leverage with scale."
    },
    {
      fromKey: "wacc",
      toKey: "rev_cagr",
      rho: -0.25,
      rationale: "Higher rates slow enterprise IT spend."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "rev_cagr",
      summary: "Verify Splunk Cloud ARR migration retention and EU/US antitrust clearance timeline",
      initialState: "verified",
      impactLevel: "low",
      isCritical: false
    }
  ]
};

// src/engine/cases/mars-kellanova.json
var mars_kellanova_default = {
  id: "deal-mars-k",
  code: "MARS-K",
  title: "Mars / Kellanova",
  sector: "Food Processing",
  region: "North America",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2024-08-14",
  closedDate: "Closed 2025-12",
  whatHappenedNext: {
    outcomeCategory: "closed_value_created",
    outcomeLabel: "Closed (unconditional)",
    dateLabel: "Closed Dec 2025",
    summary: "Won unconditional US FTC and European Commission antitrust approvals and closed December 2025, combining Pringles, Cheez-It, and Pop-Tarts with Mars Snacking at stable defensive consumer-staples cash flows.",
    sourceUrl: "https://www.sec.gov/edgar/browse/?CIK=0000055067",
    sourceLabel: "Kellanova Form 10-K & 8-K (SEC EDGAR)",
    backtestAlignment: "false_alarm",
    backtestNote: "Point-in-time base NPV was positive (+$806M, 7.7% IRR vs 7.18% WACC), while strict default committee rules (60% chance, -25% CVaR) flagged thin margin of safety at 16.4x EBITDA; deal won unconditional FTC/EC clearance."
  },
  dealDescription: "All-cash acquisition at $83.50/share (~$29.7B equity + ~$6.2B assumed net leverage = $35.9B EV, 16.4x LTM Adj. EBITDA). Illustrative case built from Aug 14, 2024 press release and Kellanova FY2023 Form 10-K ($13,122M net sales, $2,190M LTM Adj. EBITDA). Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Mars / Kellanova Definitive Merger Agreement & Form 8-K",
      date: "2024-08-14",
      facts: "$83.50/share all-cash; $35.9B total consideration including assumed net leverage (16.4x LTM Adjusted EBITDA as of Jun 29, 2024)."
    },
    {
      document: "Kellanova FY2023 Form 10-K (post WK Kellogg spin-off)",
      date: "2024-02-20",
      facts: "FY2023 net sales $13,122M across global snacking brands (Pringles, Cheez-It, Eggo, Pop-Tarts); ~$2,190M LTM Adjusted EBITDA (16.7% margin)."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Food Processing",
    currentPrice: 83.5,
    sharesOutstandingM: 355.7,
    equityPurchasePriceM: 29700,
    netDebtAssumedM: 6200,
    netDebtM: 6200,
    transactionFeesM: 250,
    baseRevenueM: 13122,
    forecastYears: 5,
    baseFxRate: 1,
    currencyPair: "DOMESTIC",
    reportingCurrency: "USD",
    localCurrency: "USD",
    runRateCostSynergiesM: 450,
    runRateRevenueSynergiesM: 400,
    synergyPhaseIn: [0.25, 0.6, 0.9, 1, 1],
    costToAchieveM: 450,
    taxRate: 0.22,
    daPctOfRevenue: 0.038,
    capexPctOfRevenue: 0.042,
    nwcPctOfDeltaRevenue: 0.02,
    hurdleRiskPremium: 0
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "5Y Global Snacking Revenue CAGR",
      kind: "operating",
      unit: "percent",
      baseValue: 0.045,
      downsideValue: 0.015,
      upsideValue: 0.075,
      minValue: -0.04,
      maxValue: 0.14,
      tooltip: "Defensive branded snacking organic growth (Pringles, Cheez-It, Pop-Tarts) from Kellanova's $13,122M FY2023 net sales base.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Kellanova FY2023 Form 10-K: Net sales $13,122M; long-term organic growth algorithm 3% to 5%"
      }
    },
    {
      key: "ebitda_margin",
      label: "Snacking Adjusted EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.175,
      downsideValue: 0.145,
      upsideValue: 0.205,
      minValue: 0.1,
      maxValue: 0.28,
      tooltip: "Branded snacking EBITDA margin anchored to Kellanova's 16.7% LTM Adjusted EBITDA ($2,190M) plus mix improvement.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Mars Aug 14, 2024 press release: 16.4x LTM Adjusted EBITDA ($2,190M on $13.1B sales = 16.7%)"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0718,
      downsideValue: 0.084,
      upsideValue: 0.062,
      minValue: 0.05,
      maxValue: 0.12,
      tooltip: "Point-in-time Aug 2024 Food Processing WACC (Damodaran Jan 2024 Food Processing table).",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2024",
        citation: "NYU Stern Jan 2024 wacc.html: Food Processing WACC 7.18% (low-beta consumer staples)"
      }
    },
    {
      key: "synergy_realization",
      label: "Procurement & Distribution Synergy",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.7,
      upsideValue: 1.2,
      minValue: 0.3,
      maxValue: 1.4,
      tooltip: "Realization of global snacking procurement, manufacturing, and emerging-market distribution synergies.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Illustrative consumer-staples synergy schedule ($450M cost, $400M revenue); not quantified in filing"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.025,
      downsideValue: 0.018,
      upsideValue: 0.032,
      minValue: 0.01,
      maxValue: 0.038,
      tooltip: "Long-term global packaged food nominal growth rate.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term consumer-staples nominal growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.3,
      rationale: "Branded volume growth improves manufacturing line utilization."
    },
    {
      fromKey: "wacc",
      toKey: "rev_cagr",
      rho: -0.2,
      rationale: "Higher consumer inflation and rates weigh modestly on snacking volumes."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "synergy_realization",
      summary: "Confirm US FTC and European Commission snacking category overlap clearance",
      initialState: "verified",
      impactLevel: "low",
      isCritical: false
    }
  ]
};

// src/engine/cases/microsoft-activision.json
var microsoft_activision_default = {
  id: "deal-msft-atvi",
  code: "MSFT-ATVI",
  title: "Microsoft / Activision Blizzard",
  sector: "Software (Entertainment)",
  region: "North America",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2022-01-18",
  closedDate: "2023-10-13",
  whatHappenedNext: {
    outcomeCategory: "closed_remedied",
    outcomeLabel: "Closed after remedies",
    dateLabel: "Closed Oct 2023",
    summary: "Delayed 21 months by FTC litigation and a UK CMA initial block before closing October 13, 2023 after divesting Activision cloud streaming rights to Ubisoft and signing 10-year console parity commitments.",
    sourceUrl: "https://www.gov.uk/cma-cases/microsoft-slash-activision-blizzard-merger-inquiry",
    sourceLabel: "UK CMA Final Merger Decision",
    backtestAlignment: "hit_blocked",
    backtestNote: "Standalone Jan 2022 financials cleared the return hurdle, while the UK CMA diligence ticket blocked approval until remedies cleared."
  },
  dealDescription: "All-cash acquisition at $95.00 per share (~$68.7B net of Activision cash; ~$75.4B equity less ~$6.7B net cash). Illustrative case built from Activision Blizzard FY2021 Form 10-K, DEF 14A, and Microsoft January 18, 2022 announcement. Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Microsoft / Activision Blizzard Merger Announcement & Form 8-K",
      date: "2022-01-18",
      facts: "$95.00/share all-cash; ~$68.7B net of Activision cash (~$75.4B equity less ~$6.7B net cash)."
    },
    {
      document: "Activision Blizzard FY2021 Form 10-K",
      date: "2022-02-25",
      facts: "FY2021 net revenues $8,803M, GAAP operating income $3,259M, net income $2,699M, cash & short-term investments $10.6B vs $3.6B long-term debt."
    },
    {
      document: "Activision Blizzard Proxy Statement (DEF 14A)",
      date: "2022-03-21",
      facts: "Board fairness opinion and long-range standalone financial projections."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Software (Entertainment)",
    currentPrice: 95,
    sharesOutstandingM: 793.7,
    equityPurchasePriceM: 75400,
    netDebtAssumedM: -6700,
    netDebtM: -6700,
    transactionFeesM: 300,
    baseRevenueM: 8803,
    forecastYears: 5,
    baseFxRate: 1,
    currencyPair: "DOMESTIC",
    reportingCurrency: "USD",
    localCurrency: "USD",
    runRateCostSynergiesM: 600,
    runRateRevenueSynergiesM: 1800,
    synergyPhaseIn: [0.2, 0.5, 0.85, 1, 1],
    costToAchieveM: 500,
    taxRate: 0.15,
    daPctOfRevenue: 0.0519,
    capexPctOfRevenue: 91e-4,
    nwcPctOfDeltaRevenue: 0.02,
    hurdleRiskPremium: 5e-3
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "5Y Revenue Growth (CAGR)",
      kind: "operating",
      unit: "percent",
      baseValue: 0.09,
      downsideValue: 0.03,
      upsideValue: 0.15,
      minValue: -0.1,
      maxValue: 0.3,
      tooltip: "Activision Blizzard FY2021 revenue grew ~9% YoY ($8,803M vs $8,086M FY2020); 5Y growth reflects franchise cadence and mobile.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Activision Blizzard FY2021 Form 10-K (p. 43): Net revenues $8,803M (+8.9% YoY)"
      }
    },
    {
      key: "ebitda_margin",
      label: "EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.4221,
      downsideValue: 0.34,
      upsideValue: 0.47,
      minValue: 0.15,
      maxValue: 0.58,
      tooltip: "FY2021 operating income $3,259M (37.0% EBIT margin) plus $457M D&A (5.19% of revenue) equals 42.2% GAAP EBITDA margin; Capex $80M (0.91%) and effective tax rate ~15%.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Activision Blizzard FY2021 Form 10-K: Operating income $3,259M + D&A $457M = $3,716M on $8,803M revenue; Capex $80M; effective tax rate 14.5%"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0731,
      downsideValue: 0.092,
      upsideValue: 0.062,
      minValue: 0.05,
      maxValue: 0.15,
      tooltip: "Point-in-time January 2022 Software (Entertainment) industry cost of capital (Damodaran Jan 2022).",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2022",
        citation: "NYU Stern Jan 2022 wacc.html: Software (Entertainment), WACC 7.31% (10Y US Treasury Jan 18, 2022 = 1.87%)"
      }
    },
    {
      key: "synergy_realization",
      label: "Game Pass & Cloud Synergy Realization",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.55,
      upsideValue: 1.25,
      minValue: 0.15,
      maxValue: 1.5,
      tooltip: "Realization of cross-platform Game Pass distribution and studio cost efficiencies.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Illustrative synergy schedule ($600M cost, $1.8B revenue at 5Y phase-in); not disclosed in filing"
      }
    },
    {
      key: "customer_retention",
      label: "Regulatory Remedy & Console Access Retention",
      kind: "binary_catalyst",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.85,
      upsideValue: 1.04,
      minValue: 0.65,
      maxValue: 1.1,
      tooltip: "Impact of UK CMA cloud streaming divestiture and 10-year console parity commitments.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Models regulatory remedy impact (UK CMA / US FTC review)"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.03,
      downsideValue: 0.02,
      upsideValue: 0.035,
      minValue: 0.01,
      maxValue: 0.04,
      tooltip: "Perpetual post-forecast cash flow growth rate.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term nominal GDP growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.4,
      rationale: "High fixed game-development costs create strong operating leverage on franchise sales."
    },
    {
      fromKey: "wacc",
      toKey: "rev_cagr",
      rho: -0.25,
      rationale: "Tighter consumer spending and higher rates tend to move together."
    },
    {
      fromKey: "customer_retention",
      toKey: "synergy_realization",
      rho: 0.45,
      rationale: "Cloud gaming regulatory remedies directly affect Game Pass distribution synergies."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "customer_retention",
      summary: "Review UK CMA cloud gaming remedy and Ubisoft streaming rights carve-out",
      initialState: "flagged",
      impactLevel: "high",
      isCritical: true
    },
    {
      nodeKey: "rev_cagr",
      summary: "Validate Call of Duty 10-year Sony PlayStation parity economics",
      initialState: "verified",
      impactLevel: "low",
      isCritical: false
    }
  ]
};

// src/engine/cases/nippon-ussteel.json
var nippon_ussteel_default = {
  id: "deal-nsc-uss",
  code: "NSC-USS",
  title: "Nippon Steel / U.S. Steel (Cross-Border JPY/USD)",
  sector: "Steel",
  region: "Asia-Pacific",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2023-12-18",
  closedDate: "Closed 2025-06 (NSA)",
  whatHappenedNext: {
    outcomeCategory: "closed_remedied",
    outcomeLabel: "Blocked then closed (NSA)",
    dateLabel: "Jan / Jun 2025",
    summary: "Blocked by Presidential Executive Order on January 3, 2025 following CFIUS national security review; later restructured and completed in June 2025 under a National Security Agreement with $11B US investment commitments and a US government golden share.",
    sourceUrl: "https://www.sec.gov/edgar/browse/?CIK=0001163302",
    sourceLabel: "United States Steel Corp. Form 10-K & 8-K (SEC EDGAR)",
    backtestAlignment: "hit_blocked",
    backtestNote: "Point-in-time gate blocked on the critical CFIUS / USW diligence blocker and high cyclical Capex ($1.8B+ BR2 spend); CFIUS indeed blocked the original structure."
  },
  dealDescription: "Cross-border all-cash offer by Japan's Nippon Steel at $55.00/share (~$14.1B equity + ~$0.8B net debt = ~$14.9B EV). Illustrative case built from Dec 18, 2023 Form 8-K and U.S. Steel FY2023 Form 10-K ($18,053M sales, $2,139M Adj. EBITDA). Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Nippon Steel / U.S. Steel Merger Agreement & Form 8-K",
      date: "2023-12-18",
      facts: "$55.00/share all-cash (~$14.1B equity, ~$14.9B EV, ~40% premium); subject to CFIUS national security review."
    },
    {
      document: "United States Steel Corp. FY2023 Form 10-K",
      date: "2024-02-02",
      facts: "FY2023 net sales $18,053M (FY2022 $21,065M); Adjusted EBITDA $2,139M (11.8%); D&A $791M (4.38%); Capex $2,576M (FY2022 $1,769M during BR2 buildout)."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Steel",
    currentPrice: 55,
    sharesOutstandingM: 256.4,
    equityPurchasePriceM: 14100,
    netDebtAssumedM: 800,
    netDebtM: 800,
    transactionFeesM: 150,
    baseRevenueM: 18053,
    forecastYears: 5,
    baseFxRate: 142.8,
    currencyPair: "USD/JPY",
    reportingCurrency: "USD",
    localCurrency: "JPY",
    fxQuoteDirection: "foreign_per_reporting",
    fxExposedRevenueShare: 0.3,
    runRateCostSynergiesM: 350,
    runRateRevenueSynergiesM: 0,
    synergyPhaseIn: [0.2, 0.5, 0.85, 1, 1],
    costToAchieveM: 300,
    taxRate: 0.21,
    daPctOfRevenue: 0.0438,
    capexPctOfRevenue: 0.085,
    nwcPctOfDeltaRevenue: 0.05,
    hurdleRiskPremium: 5e-3
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "5Y Steel Revenue Growth (CAGR)",
      kind: "operating",
      unit: "percent",
      baseValue: 0.025,
      downsideValue: -0.04,
      upsideValue: 0.08,
      minValue: -0.12,
      maxValue: 0.16,
      tooltip: "Normalized cyclical steel revenue growth from $18,053M FY2023 sales as Big River 2 mini-mill ramps.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "U.S. Steel FY2023 Form 10-K: FY2023 net sales $18,053M (vs $21,065M FY2022)"
      }
    },
    {
      key: "ebitda_margin",
      label: "Through-Cycle Steel EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.1185,
      downsideValue: 0.065,
      upsideValue: 0.175,
      minValue: 0.03,
      maxValue: 0.26,
      tooltip: "FY2023 Adjusted EBITDA margin of 11.85% ($2,139M on $18,053M sales), reflecting cyclical hot-rolled coil spreads.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "U.S. Steel FY2023 Form 10-K: Adjusted EBITDA $2,139M (11.85%), D&A $791M (4.38%)"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0986,
      downsideValue: 0.118,
      upsideValue: 0.084,
      minValue: 0.065,
      maxValue: 0.16,
      tooltip: "Point-in-time Dec 2023 Steel industry WACC (Damodaran Jan 2024 Steel table).",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2024",
        citation: "NYU Stern Jan 2024 wacc.html: Steel industry WACC 9.86%"
      }
    },
    {
      key: "fx_rate",
      label: "USD/JPY Exchange Rate",
      kind: "macro",
      unit: "fx_rate",
      baseValue: 142.8,
      downsideValue: 158,
      upsideValue: 126,
      minValue: 105,
      maxValue: 180,
      tooltip: "Cross-border JPY/USD funding & synergy translation rate at Dec 18, 2023 announcement (142.8 JPY per USD; 30% cross-border sensitivity).",
      source: {
        kind: "filing",
        label: "From market data",
        citation: "Federal Reserve H.10 Dec 18, 2023 reference rate: 1 USD = 142.8 JPY"
      }
    },
    {
      key: "customer_retention",
      label: "CFIUS & Union Commitment Scope",
      kind: "binary_catalyst",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.85,
      upsideValue: 1.04,
      minValue: 0.65,
      maxValue: 1.1,
      tooltip: "National security review (CFIUS) and United Steelworkers labor commitment risk.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Models CFIUS national-security remedy and union-agreement risk"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.02,
      downsideValue: 0.01,
      upsideValue: 0.028,
      minValue: 5e-3,
      maxValue: 0.035,
      tooltip: "Mature industrial steel perpetual growth rate.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Mature industrial growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.6,
      rationale: "Steel blast furnaces and mini-mills have steep fixed-cost leverage to realized prices and volumes."
    },
    {
      fromKey: "wacc",
      toKey: "fx_rate",
      rho: 0.35,
      rationale: "Higher US rates widen US-Japan yield differentials, lifting USD/JPY."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "customer_retention",
      summary: "Clear CFIUS national security review and United Steelworkers labor agreement",
      initialState: "flagged",
      impactLevel: "high",
      isCritical: true
    }
  ]
};

// src/engine/cases/novo-catalent.json
var novo_catalent_default = {
  id: "deal-novo-ctlt",
  code: "NOVO-CTLT",
  title: "Novo Holdings / Catalent (Cross-Border FX)",
  sector: "Drugs (Pharmaceutical)",
  region: "Europe",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2024-02-05",
  closedDate: "2024-12-18",
  whatHappenedNext: {
    outcomeCategory: "closed_remedied",
    outcomeLabel: "Closed (carve-out)",
    dateLabel: "Closed Dec 2024",
    summary: "Closed December 18, 2024 after European Commission and FTC clearance, simultaneously transferring three sterile fill-finish sites (Anagni, Bloomington, Brussels) to Novo Nordisk for $11.0B to expand Wegovy/Ozempic capacity.",
    sourceUrl: "https://www.sec.gov/edgar/browse/?CIK=0001596783",
    sourceLabel: "Catalent Form 10-K & 8-K (SEC EDGAR)",
    backtestAlignment: "early_to_call",
    backtestNote: "Standalone full-company DCF at Catalent's 13.9% FY2023 Capex intensity blocked on price; deal economics depended on Novo Nordisk's strategic $11.0B GLP-1 capacity carve-out."
  },
  dealDescription: "Cross-border all-cash buyout at $63.50/share ($16.5B enterprise value; ~$11.5B equity + ~$5.0B net debt) with $11.0B transfer of 3 fill-finish manufacturing sites (Italy, US, Belgium) to Novo Nordisk and EUR/USD operating exposure. Illustrative case built from Feb 5, 2024 announcement and Catalent FY2023 Form 10-K. Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Novo Holdings / Catalent Merger Announcement & Form 8-K",
      date: "2024-02-05",
      facts: "$63.50/share all-cash; $16.5B enterprise value; $11.0B onward sale of 3 fill-finish sites (Anagni, Bloomington, Brussels) to Novo Nordisk."
    },
    {
      document: "Catalent FY2023 Form 10-K",
      date: "2023-12-29",
      facts: "FY2023 net revenue $4,280M; Adjusted EBITDA $714M (16.7% margin); total debt ~$5.0B."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Drugs (Pharmaceutical)",
    currentPrice: 63.5,
    sharesOutstandingM: 181.1,
    equityPurchasePriceM: 11500,
    netDebtAssumedM: 5e3,
    netDebtM: 5e3,
    transactionFeesM: 200,
    baseRevenueM: 4280,
    forecastYears: 5,
    baseFxRate: 1.0746,
    currencyPair: "EUR/USD",
    reportingCurrency: "USD",
    localCurrency: "EUR",
    fxQuoteDirection: "reporting_per_foreign",
    fxExposedRevenueShare: 0.25,
    runRateCostSynergiesM: 350,
    runRateRevenueSynergiesM: 950,
    synergyPhaseIn: [0.2, 0.55, 0.85, 1, 1],
    costToAchieveM: 400,
    taxRate: 0.21,
    daPctOfRevenue: 0.0862,
    capexPctOfRevenue: 0.1388,
    nwcPctOfDeltaRevenue: 0.04,
    hurdleRiskPremium: 5e-3
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "5Y Fill-Finish Revenue Growth (CAGR)",
      kind: "operating",
      unit: "percent",
      baseValue: 0.11,
      downsideValue: 0.04,
      upsideValue: 0.17,
      minValue: -0.05,
      maxValue: 0.28,
      tooltip: "GLP-1 sterile fill-finish capacity ramp from Catalent FY2023 base ($4,280M).",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Catalent FY2023 Form 10-K: Net revenue $4,280M"
      }
    },
    {
      key: "ebitda_margin",
      label: "CDMO Adjusted EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.24,
      downsideValue: 0.167,
      upsideValue: 0.3,
      minValue: 0.1,
      maxValue: 0.4,
      tooltip: "Analyst recovery estimate (24%) from Catalent FY2023 trough of 16.7% ($714M Adjusted EBITDA on $4,280M revenue; FY2023 Capex was $594M or 13.9% of revenue).",
      source: {
        kind: "analyst",
        label: "Analyst estimate",
        citation: "Catalent FY2023 Form 10-K reported 16.7% Adjusted EBITDA ($714M) and $594M Capex (13.9%); 24% steady-state margin is an analyst recovery estimate"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0783,
      downsideValue: 0.095,
      upsideValue: 0.068,
      minValue: 0.05,
      maxValue: 0.14,
      tooltip: "Point-in-time February 2024 Drugs (Pharmaceutical) industry cost of capital (Damodaran Jan 2024).",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2024",
        citation: "NYU Stern Jan 2024 wacc.html: Drugs (Pharmaceutical), WACC 7.83% (10Y US Treasury Feb 5, 2024 = 4.16%)"
      }
    },
    {
      key: "fx_rate",
      label: "EUR/USD Exchange Rate",
      kind: "macro",
      unit: "fx_rate",
      baseValue: 1.0746,
      downsideValue: 0.97,
      upsideValue: 1.18,
      minValue: 0.85,
      maxValue: 1.35,
      tooltip: "Standard EUR/USD quote (USD per 1 EUR) applied to Catalent's ~25% European / non-US operating footprint (Anagni, Brussels).",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "ECB reference rate Feb 5, 2024: 1 EUR = 1.0746 USD; Catalent FY2023 Form 10-K: 25% non-US long-lived assets ($924M of $3,682M)"
      }
    },
    {
      key: "synergy_realization",
      label: "Fill-Finish Capacity Utilization Synergy",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.65,
      upsideValue: 1.2,
      minValue: 0.2,
      maxValue: 1.4,
      tooltip: "Realization of dedicated GLP-1 fill-finish throughput across Anagni, Bloomington, and Brussels sites.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Illustrative capacity-synergy schedule; not disclosed in filing"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.025,
      downsideValue: 0.015,
      upsideValue: 0.035,
      minValue: 5e-3,
      maxValue: 0.04,
      tooltip: "Long-term perpetual manufacturing cash flow growth.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term nominal GDP growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.45,
      rationale: "Sterile fill-finish plants have high fixed overhead; utilization lifts margins directly."
    },
    {
      fromKey: "wacc",
      toKey: "fx_rate",
      rho: -0.25,
      rationale: "Higher US rates strengthen USD, pulling EUR/USD lower."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "ebitda_margin",
      summary: "Verify FDA remediation closure at Bloomington and Brussels sterile fill-finish plants",
      initialState: "verified",
      impactLevel: "medium",
      isCritical: true
    }
  ]
};

// src/engine/cases/pfizer-seagen.json
var pfizer_seagen_default = {
  id: "deal-pfe-sgen",
  code: "PFE-SGEN",
  title: "Pfizer / Seagen",
  sector: "Drugs (Biotechnology)",
  region: "North America",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2023-03-13",
  closedDate: "2023-12-14",
  whatHappenedNext: {
    outcomeCategory: "closed_mixed_or_early",
    outcomeLabel: "Closed (early / mixed)",
    dateLabel: "Closed Dec 2023",
    summary: "Closed December 14, 2023 after donating Bavencio royalties to satisfy FTC review. Padcev EV-302 won first-line FDA approval and grew rapidly, while $31B of acquisition debt weighed on Pfizer's balance sheet; full 2030 ROI remains early to call.",
    sourceUrl: "https://www.sec.gov/edgar/browse/?CIK=0000078003",
    sourceLabel: "Pfizer Inc. Form 10-K (SEC EDGAR)",
    backtestAlignment: "early_to_call",
    backtestNote: "Point-in-time gate blocked on stretched 2030 growth and R&D ramp math; clinical performance is strong but 2030 payback is still years away."
  },
  dealDescription: "All-cash acquisition at $229.00 per share (~$43.0B enterprise value), financed largely with $31.0B of new long-term debt (May 2023 bond offering). Illustrative case built from Pfizer & Seagen March 13, 2023 press release, Seagen FY2022 Form 10-K ($1,962M revenue), and Pfizer FY2023 Form 10-K. Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Pfizer / Seagen Merger Announcement & Form 8-K",
      date: "2023-03-13",
      facts: "$229/share cash (~$43B EV); Pfizer projected >$10B risk-adjusted 2030 revenue and ~$1B cost efficiencies in Year 3 post-close."
    },
    {
      document: "Pfizer Senior Notes Offering (Form 424B2) & FY2023 Form 10-K",
      date: "2023-12-14",
      facts: "$31B new long-term debt issued May 2023 to fund acquisition; deal completed December 14, 2023."
    },
    {
      document: "Seagen FY2022 Form 10-K",
      date: "2023-02-15",
      facts: "FY2022 total revenue $1,962M across Padcev, Adcetris, Tukysa, Tivdak, and royalty streams."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Drugs (Biotechnology)",
    currentPrice: 229,
    sharesOutstandingM: 187.8,
    equityPurchasePriceM: 43e3,
    netDebtAssumedM: 0,
    netDebtM: 0,
    transactionFeesM: 350,
    baseRevenueM: 1962,
    forecastYears: 8,
    baseFxRate: 1,
    currencyPair: "DOMESTIC",
    reportingCurrency: "USD",
    localCurrency: "USD",
    runRateCostSynergiesM: 1e3,
    runRateRevenueSynergiesM: 0,
    synergyPhaseIn: [0.2, 0.55, 1, 1, 1, 1, 1, 1],
    costToAchieveM: 600,
    taxRate: 0.15,
    daPctOfRevenue: 0.04,
    capexPctOfRevenue: 0.05,
    nwcPctOfDeltaRevenue: 0.08,
    hurdleRiskPremium: 5e-3,
    initialEbitdaMargin: -0.25,
    marginRampYears: 5,
    financingDebtM: 31e3,
    financingInterestRate: 0.0493
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "8Y Oncology Revenue CAGR (FY22 to 2030)",
      kind: "operating",
      unit: "percent",
      baseValue: 0.226,
      downsideValue: 0.13,
      upsideValue: 0.29,
      minValue: 0,
      maxValue: 0.42,
      tooltip: "Implied 8-year CAGR from Seagen FY2022 actual revenue ($1,962M) to Pfizer's >$10B risk-adjusted 2030 revenue goal. Revenue synergies are captured inside this trajectory with zero double-counting.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Seagen FY2022 Form 10-K ($1,962M revenue) & Pfizer Mar 13, 2023 announcement (>$10B risk-adjusted 2030 revenue target)"
      }
    },
    {
      key: "ebitda_margin",
      label: "Mature Commercial Oncology EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.3359,
      downsideValue: 0.22,
      upsideValue: 0.44,
      minValue: 0.05,
      maxValue: 0.55,
      tooltip: "Steady-state commercial pharma EBITDA margin reached by Year 5, ramping linearly from Seagen's FY2022 operating loss (~-25% EBITDA margin due to R&D investment).",
      source: {
        kind: "analyst",
        label: "Analyst estimate",
        citation: "Seagen FY2022 10-K operating loss (-$610M) ramping over 5 years toward Damodaran Drugs (Pharmaceutical) mature margin benchmark"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0932,
      downsideValue: 0.112,
      upsideValue: 0.078,
      minValue: 0.055,
      maxValue: 0.16,
      tooltip: "Point-in-time March 2023 Drugs (Biotechnology) industry cost of capital (Damodaran Jan 2023).",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2023",
        citation: "NYU Stern Jan 2023 wacc.html: Drugs (Biotechnology), WACC 9.32%; Pfizer May 2023 $31B senior notes weighted coupon 4.93% (Form 424B2)"
      }
    },
    {
      key: "synergy_realization",
      label: "Cost & Commercial Synergy Realization",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.6,
      upsideValue: 1.2,
      minValue: 0.2,
      maxValue: 1.4,
      tooltip: "Realization of Pfizer's stated ~$1B Year-3 cost efficiencies and global oncology commercial reach.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Pfizer Mar 13, 2023 press release: ~$1B expected cost efficiencies in Year 3 post-close"
      }
    },
    {
      key: "customer_retention",
      label: "Clinical Pipeline & Padcev/Adcetris Probability",
      kind: "binary_catalyst",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.72,
      upsideValue: 1.15,
      minValue: 0.45,
      maxValue: 1.3,
      tooltip: "Clinical trial readout and label-expansion risk across late-stage ADC oncology assets.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Models biotech clinical approval and commercial uptake dispersion"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.025,
      downsideValue: 0.01,
      upsideValue: 0.035,
      minValue: 0,
      maxValue: 0.04,
      tooltip: "Post-2030 terminal cash flow growth reflecting patent lifecycle.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Pharma patent-cliff moderated terminal growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "customer_retention",
      toKey: "rev_cagr",
      rho: 0.5,
      rationale: "Oncology clinical label expansions directly drive 2030 revenue trajectory."
    },
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.4,
      rationale: "High gross-margin oncology drugs scale EBITDA margin rapidly with volume."
    },
    {
      fromKey: "wacc",
      toKey: "rev_cagr",
      rho: -0.15,
      rationale: "Higher financing costs weigh on R&D reinvestment capacity."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "customer_retention",
      summary: "Review Phase 3 EV-302 Padcev first-line bladder cancer data and FTC divestiture scope",
      initialState: "in_progress",
      impactLevel: "medium",
      isCritical: false
    },
    {
      nodeKey: "wacc",
      summary: "Verify $31B acquisition debt tranche covenant headroom and rating-agency impact",
      initialState: "verified",
      impactLevel: "low",
      isCritical: false
    }
  ]
};

// src/engine/cases/renesas-altium.json
var renesas_altium_default = {
  id: "deal-rnecy-alu",
  code: "RNECY-ALU",
  title: "Renesas / Altium (Cross-Border AUD/USD)",
  sector: "Software (System & Application)",
  region: "Asia-Pacific",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2024-02-15",
  closedDate: "2024-08-01",
  whatHappenedNext: {
    outcomeCategory: "closed_mixed_or_early",
    outcomeLabel: "Closed (fast, high multiple)",
    dateLabel: "Closed Aug 2024",
    summary: "Cleared Australian FIRB, US CFIUS, and shareholder votes cleanly and closed August 1, 2024 on schedule. Paid ~22x FY2023 revenue (~60x EBITDA), making long-term ROI dependent on silicon-plus-EDA cross-selling.",
    sourceUrl: "https://www.renesas.com/en/about/newsroom/renesas-completes-acquisition-altium",
    sourceLabel: "Renesas Electronics Official Completion Release",
    backtestAlignment: "early_to_call",
    backtestNote: "Point-in-time standalone DCF blocked at ~22x revenue / ~60x EBITDA; regulatory close was seamless, while multi-year cross-sell ROI remains early to judge."
  },
  dealDescription: "Cross-border all-cash acquisition of Australia-listed Altium by Japan's Renesas at A$68.50/share (~A$9.1B / ~US$5.92B equity, net of ~US$200M cash = ~US$5.82B EV). Illustrative case built from Feb 15, 2024 Scheme Implementation Agreement and Altium FY2023 Annual Report (US$263M revenue, 36.5% EBITDA margin). Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Renesas / Altium Scheme Implementation Agreement",
      date: "2024-02-15",
      facts: "A$68.50/share cash (~A$9.1B / \xA5887.9B / ~US$5.92B equity value); closed August 1, 2024."
    },
    {
      document: "Altium Limited FY2023 Annual Report (ended Jun 30, 2023)",
      date: "2023-08-21",
      facts: "FY2023 revenue US$263.3M; EBITDA margin 36.5% (~US$96M EBITDA); 77% recurring revenue; ~US$200M net cash."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Software (System & Application)",
    currentPrice: 44.5,
    sharesOutstandingM: 132.9,
    equityPurchasePriceM: 5915,
    netDebtAssumedM: -200,
    netDebtM: -200,
    transactionFeesM: 100,
    baseRevenueM: 263.3,
    forecastYears: 7,
    baseFxRate: 0.65,
    currencyPair: "AUD/USD",
    reportingCurrency: "USD",
    localCurrency: "AUD",
    fxQuoteDirection: "reporting_per_foreign",
    fxExposedRevenueShare: 0.35,
    runRateCostSynergiesM: 40,
    runRateRevenueSynergiesM: 150,
    synergyPhaseIn: [0.15, 0.4, 0.7, 0.9, 1, 1, 1],
    costToAchieveM: 80,
    taxRate: 0.22,
    daPctOfRevenue: 0.04,
    capexPctOfRevenue: 0.03,
    nwcPctOfDeltaRevenue: 0.02,
    hurdleRiskPremium: 0
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "7Y PCB & Cloud EDA Revenue CAGR",
      kind: "operating",
      unit: "percent",
      baseValue: 0.18,
      downsideValue: 0.1,
      upsideValue: 0.26,
      minValue: 0,
      maxValue: 0.4,
      tooltip: "Altium Designer + Altium 365 cloud platform revenue CAGR from US$263.3M FY2023 base toward management's US$500M medium-term goal.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Altium FY2023 Annual Report: US$263.3M revenue, 77% recurring"
      }
    },
    {
      key: "ebitda_margin",
      label: "EDA Software EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.365,
      downsideValue: 0.3,
      upsideValue: 0.43,
      minValue: 0.18,
      maxValue: 0.52,
      tooltip: "Altium FY2023 reported EBITDA margin of 36.5% (US$96M on US$263.3M revenue).",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Altium FY2023 Annual Report: 36.5% EBITDA margin (~US$96M)"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0928,
      downsideValue: 0.11,
      upsideValue: 0.078,
      minValue: 0.06,
      maxValue: 0.15,
      tooltip: "Point-in-time Feb 2024 Software (System & Application) WACC (Damodaran Jan 2024).",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2024",
        citation: "NYU Stern Jan 2024 wacc.html: Software (System & Application) WACC 9.28%"
      }
    },
    {
      key: "fx_rate",
      label: "AUD/USD Exchange Rate",
      kind: "macro",
      unit: "fx_rate",
      baseValue: 0.65,
      downsideValue: 0.58,
      upsideValue: 0.72,
      minValue: 0.5,
      maxValue: 0.85,
      tooltip: "Cross-border AUD/USD rate at Feb 15, 2024 announcement (1 AUD = 0.650 USD; 35% non-USD operating exposure).",
      source: {
        kind: "filing",
        label: "From market data",
        citation: "RBA Feb 15, 2024 reference rate: 1 AUD = 0.650 USD"
      }
    },
    {
      key: "synergy_realization",
      label: "Embedded Silicon & EDA Cross-Sell",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.55,
      upsideValue: 1.3,
      minValue: 0.1,
      maxValue: 1.5,
      tooltip: "Realization of Renesas microcontroller + Altium 365 electronics-system design cross-sell.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Illustrative cross-sell synergy schedule; not quantified in filing"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.03,
      downsideValue: 0.02,
      upsideValue: 0.035,
      minValue: 0.01,
      maxValue: 0.04,
      tooltip: "Long-term nominal GDP growth assumption.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term nominal GDP growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.35,
      rationale: "Recurring SaaS PCB seats expand margin as cloud adoption grows."
    },
    {
      fromKey: "wacc",
      toKey: "fx_rate",
      rho: -0.25,
      rationale: "Higher US rates strengthen USD against AUD."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "rev_cagr",
      summary: "Verify FIRB / CFIUS clearance and Altium 365 cloud enterprise renewal rates",
      initialState: "verified",
      impactLevel: "low",
      isCritical: false
    }
  ]
};

// src/engine/cases/teladoc-livongo.json
var teladoc_livongo_default = {
  id: "deal-tdoc-lvgo",
  code: "TDOC-LVGO",
  title: "Teladoc / Livongo",
  sector: "Healthcare Information and Technology",
  region: "North America",
  disclaimer: "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.",
  announcedDate: "2020-08-05",
  closedDate: "2020-10-30",
  whatHappenedNext: {
    outcomeCategory: "closed_impaired",
    outcomeLabel: "Closed ($13.4B write-down)",
    dateLabel: "Impaired FY2022",
    summary: "Closed October 30, 2020 at pandemic peak valuations. As post-pandemic telehealth and chronic-care member growth slowed, Teladoc recorded $13.4B in cumulative goodwill impairment charges in FY2022 Form 10-K.",
    sourceUrl: "https://www.sec.gov/edgar/browse/?CIK=0001477449",
    sourceLabel: "Teladoc Health FY2022 Form 10-K (SEC EDGAR)",
    backtestAlignment: "hit_blocked",
    backtestNote: "Point-in-time gate blocked at announcement: paying $18.3B EV for $170M FY2019 revenue (-35% EBIT margin) left almost zero margin of safety."
  },
  dealDescription: "Cash-and-stock merger valuing Livongo at ~$18.5B equity (~$18.26B EV net of $392M cash) on August 5, 2020. Illustrative case built from Livongo FY2019 Form 10-K ($170.2M revenue, -$60.4M operating loss) and merger Form 8-K. Not affiliated with or endorsed by the companies.",
  filings: [
    {
      document: "Teladoc / Livongo Merger Announcement & Form 8-K",
      date: "2020-08-05",
      facts: "0.5920 Teladoc shares + $11.33 cash (~$18.5B equity value); management targeted $500M run-rate revenue synergies by 2025 and $60M cost synergies."
    },
    {
      document: "Livongo Health FY2019 Form 10-K",
      date: "2020-03-24",
      facts: "FY2019 total revenue $170.2M; operating loss -$60.4M (-35.5% operating margin); $392M cash & short-term investments."
    }
  ],
  model: {
    type: "ma_acquirer",
    isPublicTarget: true,
    currencySymbol: "$",
    industryName: "Healthcare Information and Technology",
    currentPrice: 158.98,
    sharesOutstandingM: 116.4,
    equityPurchasePriceM: 18500,
    netDebtAssumedM: -392,
    netDebtM: -392,
    transactionFeesM: 150,
    baseRevenueM: 170.2,
    forecastYears: 7,
    baseFxRate: 1,
    currencyPair: "DOMESTIC",
    reportingCurrency: "USD",
    localCurrency: "USD",
    runRateCostSynergiesM: 60,
    runRateRevenueSynergiesM: 500,
    synergyPhaseIn: [0.15, 0.35, 0.6, 0.85, 1, 1, 1],
    costToAchieveM: 150,
    taxRate: 0.21,
    daPctOfRevenue: 0.04,
    capexPctOfRevenue: 0.04,
    nwcPctOfDeltaRevenue: 0.05,
    hurdleRiskPremium: 5e-3,
    initialEbitdaMargin: -0.32,
    marginRampYears: 5
  },
  drivers: [
    {
      key: "rev_cagr",
      label: "7Y Chronic-Care Revenue CAGR",
      kind: "operating",
      unit: "percent",
      baseValue: 0.38,
      downsideValue: 0.18,
      upsideValue: 0.52,
      minValue: 0,
      maxValue: 0.65,
      tooltip: "High-growth digital chronic-care trajectory from Livongo's $170.2M FY2019 Form 10-K revenue base.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Livongo FY2019 Form 10-K: FY2019 revenue $170.2M (+149% YoY); 7Y normalization is an analyst estimate"
      }
    },
    {
      key: "ebitda_margin",
      label: "Mature Digital Health EBITDA Margin",
      kind: "operating",
      unit: "percent",
      baseValue: 0.22,
      downsideValue: 0.1,
      upsideValue: 0.32,
      minValue: -0.1,
      maxValue: 0.42,
      tooltip: "Steady-state margin reached by Year 5, ramping linearly from Livongo's FY2019 -32% EBITDA margin.",
      source: {
        kind: "analyst",
        label: "Analyst estimate",
        citation: "Livongo FY2019 Form 10-K operating loss -$60.4M (-35.5%); 22% mature target is an analyst estimate"
      }
    },
    {
      key: "wacc",
      label: "Discount Rate (WACC)",
      kind: "macro",
      unit: "percent",
      baseValue: 0.0712,
      downsideValue: 0.095,
      upsideValue: 0.06,
      minValue: 0.05,
      maxValue: 0.15,
      tooltip: "Point-in-time Aug 2020 Healthcare IT WACC: Damodaran Jan 2020 7.98% adjusted -86 bps for 10Y Treasury fall (1.92% to 0.55% floor).",
      source: {
        kind: "damodaran",
        label: "Point-in-time Damodaran 2020",
        citation: "NYU Stern Jan 2020 Healthcare Information & Technology WACC adjusted to Aug 5, 2020 Treasury yield (FRED DGS10 = 0.55%)"
      }
    },
    {
      key: "synergy_realization",
      label: "Cross-Sell Revenue Synergy Realization",
      kind: "operating",
      unit: "ratio",
      baseValue: 1,
      downsideValue: 0.4,
      upsideValue: 1.25,
      minValue: 0,
      maxValue: 1.5,
      tooltip: "Share of Teladoc's announced $500M 2025 revenue synergies and $60M cost synergies realized.",
      source: {
        kind: "filing",
        label: "From filing",
        citation: "Teladoc / Livongo Aug 5, 2020 Form 8-K: $500M run-rate revenue synergies by 2025, $60M cost synergies"
      }
    },
    {
      key: "term_growth",
      label: "Terminal Growth Rate",
      kind: "valuation",
      unit: "percent",
      baseValue: 0.025,
      downsideValue: 0.015,
      upsideValue: 0.035,
      minValue: 0.01,
      maxValue: 0.04,
      tooltip: "Long-term nominal GDP growth assumption.",
      source: {
        kind: "assumption",
        label: "Assumption",
        citation: "Long-term nominal GDP growth assumption"
      }
    }
  ],
  correlations: [
    {
      fromKey: "rev_cagr",
      toKey: "ebitda_margin",
      rho: 0.5,
      rationale: "Member retention and utilization scale chronic-care gross profit over fixed R&D and SG&A."
    },
    {
      fromKey: "rev_cagr",
      toKey: "synergy_realization",
      rho: 0.45,
      rationale: "Employer cross-sell depends directly on sustained telehealth demand."
    }
  ],
  diligenceTasks: [
    {
      nodeKey: "synergy_realization",
      summary: "Audit $500M cross-sell overlap across Teladoc and Livongo enterprise health-plan clients",
      initialState: "in_progress",
      impactLevel: "high",
      isCritical: false
    }
  ]
};

// src/engine/presets.ts
var PUBLIC_CASE_DISCLAIMER = "Illustrative case built from public filings. Not affiliated with or endorsed by the companies.";
var PUBLIC_FILING_CASES = [
  broadcom_vmware_default,
  pfizer_seagen_default,
  microsoft_activision_default,
  novo_catalent_default,
  adobe_figma_default,
  teladoc_livongo_default,
  cisco_splunk_default,
  nippon_ussteel_default,
  adnoc_covestro_default,
  renesas_altium_default,
  amazon_irobot_default,
  mars_kellanova_default
];
function stdDevFromDamodaranOrRange(key, unit, downside, upside, industryName) {
  const span = Math.abs(upside - downside);
  if (Number.isFinite(span) && span > 1e-6) {
    if (key === "term_growth") {
      return Number(Math.max(2e-3, Math.min(6e-3, span / 3.29)).toFixed(4));
    }
    const minFloor = unit === "percent" ? 4e-3 : unit === "fx_rate" ? 0.01 : 0.02;
    return Number(Math.max(minFloor, span / 3.29).toFixed(4));
  }
  const damo = buildDamodaranDefaults(industryName);
  if (key === "wacc") return damo.waccStdDev;
  if (key === "ebitda_margin") return damo.ebitdaMarginStdDev;
  if (key === "rev_cagr") return damo.revenueCagrStdDev;
  if (key === "term_growth") return 3e-3;
  return unit === "percent" ? 0.02 : 0.08;
}
function buildDealFromPublicCase(caseDef, projectKey, nowIso, ticketStartIdx) {
  const meta = {
    id: caseDef.id,
    code: caseDef.code,
    title: caseDef.title,
    sector: caseDef.sector,
    region: caseDef.region,
    announcedDate: caseDef.announcedDate,
    whatHappenedNext: caseDef.whatHappenedNext,
    dealDescription: caseDef.dealDescription,
    disclaimer: caseDef.disclaimer || PUBLIC_CASE_DISCLAIMER,
    template: "ma_acquirer",
    projectKey,
    icIssueKey: `${projectKey}-${ticketStartIdx}`,
    createdAt: nowIso,
    updatedAt: nowIso,
    isDemo: true,
    thresholds: {
      targetUpsidePct: 0,
      minHurdleProbability: 0.6,
      driftHurdleProbability: 0.75,
      maxCvar5LossPct: 25,
      blockOnCriticalJira: true,
      requirePositiveNpv: true,
      diligenceRules: {
        ...DEFAULT_DILIGENCE_IMPACT_RULES,
        staleWideningEnabled: false
      }
    },
    ...caseDef.code === "AVGO-VMW" ? {
      postCloseMilestones: [
        {
          id: "ms-avgo-y3",
          title: "Year-3 pro forma EBITDA target ($8.5B run-rate within 3 years of close)",
          category: "financial_target",
          promisedAmountM: 8500,
          deliveredAmountM: 0,
          targetDate: "Year 3",
          status: "on_track",
          notes: "Disclosed in Broadcom May 26, 2022 announcement (~$8.5B pro forma EBITDA target within three years of close). Delivered progress starts at $0 at announcement.",
          updatedAt: nowIso
        }
      ]
    } : {}
  };
  let nextTicket = ticketStartIdx + 1;
  const nodes = caseDef.drivers.map((d) => {
    const tasks = caseDef.diligenceTasks.filter((t) => t.nodeKey === d.key);
    return {
      id: `${caseDef.id}-${d.key}`,
      key: d.key,
      label: d.label,
      kind: d.kind,
      unit: d.unit,
      baseValue: d.baseValue,
      downsideValue: d.downsideValue,
      upsideValue: d.upsideValue,
      stdDev: stdDevFromDamodaranOrRange(
        d.key,
        d.unit,
        d.downsideValue,
        d.upsideValue,
        caseDef.model.industryName ?? caseDef.sector
      ),
      minValue: d.minValue,
      maxValue: d.maxValue,
      tooltip: d.tooltip,
      source: d.source,
      lastVerifiedAt: nowIso,
      ttlDays: d.key === "term_growth" ? 90 : 30,
      jiraBindings: tasks.map((t) => ({
        issueKey: `${projectKey}-${nextTicket++}`,
        summary: t.summary,
        statusName: t.initialState === "verified" ? "Done" : t.initialState === "flagged" ? "Flagged" : "In Progress",
        diligenceState: t.initialState,
        impactLevel: t.impactLevel,
        isCritical: t.isCritical,
        varianceMultiplier: t.initialState === "verified" ? 1 : DILIGENCE_MULTIPLIERS[t.initialState],
        updatedAt: nowIso
      }))
    };
  });
  const graph = {
    thesisId: caseDef.id,
    model: { ...caseDef.model },
    nodes,
    correlations: [...caseDef.correlations],
    updatedAt: nowIso
  };
  return { meta, graph };
}
function createPortfolioDemoDeals(projectKey = "CD", nowIso = (/* @__PURE__ */ new Date()).toISOString()) {
  let cursor = 1;
  return PUBLIC_FILING_CASES.map((caseDef) => {
    const built = buildDealFromPublicCase(caseDef, projectKey, nowIso, cursor);
    cursor += 1 + caseDef.diligenceTasks.length;
    return built;
  });
}

// qa/v6-proof/V6-1/check-steady-capex.ts
var deals = createPortfolioDemoDeals("CD");
var FIXED_NOW = Date.UTC(2026, 2, 1);
for (const { meta, graph } of deals) {
  const m = graph.model;
  const da = m.daPctOfRevenue ?? 0.04;
  const capex = m.capexPctOfRevenue ?? 0.04;
  const tgNode = graph.nodes.find((n) => n.key === "term_growth");
  const tg = tgNode?.baseValue ?? 0.025;
  const steadyCapex = capex > da ? Math.min(capex, da * (1 + tg * 3)) : capex;
  console.log(
    `${meta.code.padEnd(11)} | da=${(da * 100).toFixed(2)}% capex=${(capex * 100).toFixed(2)}% -> steadyCapex=${(steadyCapex * 100).toFixed(2)}%`
  );
}
