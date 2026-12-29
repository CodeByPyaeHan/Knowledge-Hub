import { formatImageModules } from "../utils/imageHelper";

export const quizImages = formatImageModules(
  import.meta.glob("../assets/images/quiz/*.{png,jpg,jpeg,webp}", {
    eager: true,
  }),
);

export const memoryImages = formatImageModules(
  import.meta.glob("../assets/images/memory_game/*.{png,jpg,jpeg,webp}", {
    eager: true,
  }),
);
export const mapImages = formatImageModules(
  import.meta.glob("../assets/images/scout/*.{png,jpg,jpeg,webp}", {
    eager: true,
  }),
);
export const scrambleImages = formatImageModules(
  import.meta.glob("../assets/images/scramble/*.{png,jpg,jpeg,webp}", {
    eager: true,
  }),
);

export const magwayImages = formatImageModules(
  import.meta.glob("../assets/images/magway/*.{png,jpg,jpeg,webp}", {
    eager: true,
  }),
);
