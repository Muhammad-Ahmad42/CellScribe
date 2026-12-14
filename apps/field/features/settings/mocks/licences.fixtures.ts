import type { Licence } from "../schemas/settings";

const MIT =
  "Permission is hereby granted to any person obtaining a copy of this software to deal in the software without restriction, subject to the copyright notice and this permission notice being included in all copies.";

export const licenceFixtures = {
  sample: [
    { name: "React", version: "19.3.0", licence: "MIT", text: MIT },
    { name: "React Native", version: "0.88.2", licence: "MIT", text: MIT },
    { name: "Expo", version: "58.1.3", licence: "MIT", text: MIT },
    {
      name: "MapLibre",
      version: "11.4.0",
      licence: "BSD-3-Clause",
      text: "Redistribution and use in source and binary forms, with or without modification, are permitted provided that the copyright notice, this list of conditions and the disclaimer are retained.",
    },
    {
      name: "Inter",
      version: "4.1",
      licence: "SIL Open Font License",
      text: "This Font Software is licensed under the SIL Open Font License, Version 1.1. It may be used, studied, modified and redistributed, provided it is not sold by itself.",
    },
  ],
} satisfies Record<string, Licence[]>;
// Licence notice fixtures: React, React Native and Expo (MIT), MapLibre (BSD-3-Clause) and Inter (SIL Open Font License).
