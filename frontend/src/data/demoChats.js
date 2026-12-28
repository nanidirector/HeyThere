import lake from "../assets/chirp-lake.webp";

export function makeChats() {
  const now = Date.now();

  // Create a sample message with a relative timestamp
  function msg(minutesAgo, mine, text, image) {
    const at = now - minutesAgo * 60000;

    return {
      id: at,
      at,
      mine,
      text,
      image,
    };
  }

  return [
    {
      id: "tara",
      name: "Tara Mehta",
      color: "#ffcf9f",

      messages: [
        msg(
          3060,
          false,
          "I found your old camera!"
        ),

        msg(
          3055,
          true,
          "The little silver one?"
        ),

        msg(
          3050,
          false,
          "Yes! Still has a few shots left."
        ),

        msg(
          3030,
          true,
          "Let’s take it somewhere this week."
        ),

        msg(
          3018,
          false,
          "I know just the place."
        ),

        msg(
          1480,
          false,
          "Free for a day trip?"
        ),

        msg(
          1475,
          true,
          "Nothing yet. What are you thinking?"
        ),

        msg(
          1470,
          false,
          "An early start, a long walk, and no laptops."
        ),

        msg(
          1468,
          true,
          "You had me at no laptops 😄"
        ),

        msg(
          40,
          false,
          "Remember the lake we found last winter?"
        ),

        msg(
          36,
          true,
          "The one past the pine trees?"
        ),

        msg(
          32,
          false,
          "This one. Found it in my camera roll!",
          lake
        ),

        msg(
          20,
          true,
          "I still have that photo on my wall."
        ),

        msg(
          8,
          false,
          "Same spot tomorrow?"
        ),

        msg(
          2,
          true,
          "I’ll bring the chai ☕"
        ),
      ],
    },

    {
      id: "dev",
      name: "Dev Kumar",
      color: "#b5ded7",

      messages: [
        msg(
          21,
          true,
          "How did the demo go?"
        ),

        msg(
          12,
          false,
          "It worked on the first try!"
        ),
      ],
    },

    {
      id: "isha",
      name: "Isha Rao",
      color: "#e4ccff",

      messages: [
        msg(
          28,
          false,
          "Save me a seat by the window."
        ),
      ],
    },

    {
      id: "arjun",
      name: "Arjun Das",
      color: "#f6df94",

      messages: [
        msg(
          63,
          true,
          "On my way!"
        ),
      ],
    },

    {
      id: "mira",
      name: "Mira Shah",
      color: "#fdc9cf",

      messages: [
        msg(
          150,
          false,
          "That playlist is perfect 🎧"
        ),
      ],
    },

    {
      id: "kabir",
      name: "Kabir Sen",
      color: "#bddafa",

      messages: [
        msg(
          1570,
          false,
          "Sunday cricket?"
        ),
      ],
    },
  ];
}