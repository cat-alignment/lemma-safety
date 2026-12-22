/*
  Mentor–mentee matching: the projects shown on the home page.

  EVERYTHING BELOW IS PLACEHOLDER CONTENT. The mentors, affiliations and
  projects are invented to show the layout; replace them with real ones before
  the page is linked from the site.

  To add a project, copy one of the entries in `projects` and edit it.
    id            unique, used in the link (?project=id)
    categories    ids from `categories` below: the subject areas, on the filter menu
    areas         free-text research areas, shown as tags on the project
    about         paragraphs for "About the project": what it is, why it matters
                  and what the mentee will do
    hours         minimum hours per week for a mentee
    involvement   one of `involvement` below
    inCambridge   true if the project can be done in person in Cambridge
    online        true if the project can be done online
    recent        true shows "Recently added"
    host          optional: an organisation hosting the project
    teamLed       true shows "Supervised by the <host> team" instead of mentors
    stipend       true shows "Intends to offer a stipend"
*/
window.LEMMA_MATCHING = {
  // Set open to true and give the form's address when applications open.
  applications: { open: false, url: "", note: "Applications are closed." },

  categories: [
    { id: "game", name: "Game theory & protocols", icon: "game" },
    { id: "learning", name: "Learning theory", icon: "learning" },
    { id: "agents", name: "Agent foundations", icon: "agents" },
    { id: "estimation", name: "Mechanistic estimation", icon: "estimation" },
    { id: "interp", name: "Interpretability", icon: "interp" },
  ],

  involvement: [
    "Work together (5+ hours/week)",
    "Detailed guidance (2+ hours/week)",
    "Guidance (1+ hour/week)",
    "Occasional guidance",
  ],

  projects: [
    {
      id: "debate-bounded-debaters",
      title: "When does debate reward honesty?",
      mentors: [{ name: "Mentor A", affiliation: "Example University", role: "Researcher" }],
      summary: "If two debaters and their judge have limited time to reason, when is telling the truth still the best strategy?",
      categories: ["game"],
      areas: ["Debate", "Scalable oversight"],
      hours: 10,
      involvement: "Guidance (1+ hour/week)",
      team: "2–3 mentees",
      location: "Cambridge or online",
      inCambridge: true,
      online: true,
      recent: true,
      about: [
        "Start with a proof that honest debate works when both sides have unlimited computing power. Give each side a fixed budget for searching through arguments. Which step in the proof first needs more time than the debaters have?",
        "You’ll meet your mentor each week to work towards a proof for a bounded game or a counterexample. Keep a shared record of the assumptions each argument uses.",
      ],
      prerequisites: [
        "You should know complexity classes and interactive proofs at the level of a first graduate course. You can pick up the game theory as you go.",
      ],
    },
    {
      id: "program-equilibrium",
      title: "Cooperation between agents that can read each other’s code",
      mentors: [
        { name: "Mentor B", affiliation: "Example Institute", role: "Research fellow" },
        { name: "Mentor C", affiliation: "Example Institute", role: "PhD student" },
      ],
      summary: "Two programs can agree to cooperate if each can prove the other will. How much can you change the code before that agreement breaks down?",
      categories: ["game", "agents"],
      areas: ["Open-source game theory", "Decision theory"],
      hours: 8,
      involvement: "Detailed guidance (2+ hours/week)",
      team: "2 mentees",
      location: "Online",
      inCambridge: false,
      online: true,
      recent: false,
      about: [
        "A small change to a program’s source code can break a proof of cooperation even when the program behaves exactly as before. That matters for agents that interact with slightly different versions of themselves.",
        "Choose a simple game and define what it means for cooperation to survive a change in either program. Try allowing each agent to cooperate with some probability.",
      ],
      prerequisites: [
        "Mathematical logic including the incompleteness theorems. Familiarity with Löb’s theorem is useful.",
      ],
    },
    {
      id: "learning-coefficients",
      title: "Learning coefficients in small transformers",
      host: "Example Lab",
      mentors: [{ name: "Mentor D", affiliation: "Example Lab", role: "Researcher" }],
      stipend: true,
      summary: "Test how well sampling methods estimate a model’s local learning coefficient in cases where you can calculate it exactly.",
      categories: ["learning"],
      areas: ["Singular learning theory", "Top-down learning theory"],
      hours: 15,
      involvement: "Detailed guidance (2+ hours/week)",
      team: "2–3 mentees",
      location: "Cambridge or online",
      inCambridge: true,
      online: true,
      recent: true,
      about: [
        "A change in the estimated learning coefficient during training could come from the model or from the way you sample its parameters. To tell them apart, start with a family of models whose coefficients you can derive by hand.",
        "Run several estimators on those models and track how far each answer moves as you vary the sampling settings.",
      ],
      prerequisites: [
        "You’ll need Bayesian statistics and enough algebraic geometry to follow the statement of resolution of singularities. You should be comfortable writing numerical code.",
      ],
    },
    {
      id: "deep-linear-dynamics",
      title: "Solving the dynamics of nonlinear networks",
      mentors: [{ name: "Mentor E", affiliation: "Example University", role: "Postdoc" }],
      summary: "A deep linear network admits an exact solution for gradient flow. Can you recover one after adding a single nonlinear layer?",
      categories: ["learning"],
      areas: ["Learning dynamics", "Bottom-up learning theory"],
      hours: 10,
      involvement: "Guidance (1+ hour/week)",
      team: "1–2 mentees",
      location: "Cambridge",
      inCambridge: true,
      online: false,
      recent: false,
      about: [
        "Deep linear networks can spend long stretches of training making little progress. The equations for their weights have conserved quantities that help explain these plateaus.",
        "Look for a quantity that survives when you add a nonlinearity or a simple attention layer. Compare the learning curve you predict with a simulation.",
      ],
      prerequisites: [
        "Ordinary differential equations and linear algebra. Some exposure to random matrices is helpful.",
      ],
    },
    {
      id: "stat-phys-feature-learning",
      title: "How finite networks learn features",
      mentors: [{ name: "Mentor F", affiliation: "Example University", role: "Lecturer" }],
      summary: "Use statistical physics to predict how a network’s width affects the features it learns, then test your predictions on a small model.",
      categories: ["learning"],
      areas: ["Statistical mechanics of learning", "Top-down learning theory"],
      hours: 12,
      involvement: "Guidance (1+ hour/week)",
      team: "2 mentees",
      location: "Online",
      inCambridge: false,
      online: true,
      recent: false,
      about: [
        "In the infinite-width kernel limit, training leaves the features fixed. For a network of finite width, how much do they move?",
        "Your mentor will help you calculate the leading correction for a simple architecture. Train networks of different widths to check how the size of that correction scales.",
      ],
      prerequisites: [
        "Statistical mechanics, including the replica or saddle-point method. Suited to students with a physics background.",
      ],
    },
    {
      id: "computable-aixi",
      title: "What can a computable version of AIXI guarantee?",
      mentors: [{ name: "Mentor G", affiliation: "Example Lab", role: "Researcher" }],
      summary: "Compare proposals for approximating the ideal agent AIXI. Which guarantees survive when an agent has to reason about a world that includes itself?",
      categories: ["agents"],
      areas: ["Solomonoff induction and AIXI", "Unbounded agents"],
      hours: 8,
      involvement: "Occasional guidance",
      team: "1–2 mentees",
      location: "Online",
      inCambridge: false,
      online: true,
      recent: false,
      about: [
        "AIXI is an idealised model of a decision maker. A practical implementation would need a finite time budget, and an agent embedded in its environment may have to predict its own behaviour.",
        "Compare time bounds and reflective oracles as ways of addressing these problems. For each property that a proposal preserves, give a short proof or point to one in the literature.",
      ],
      prerequisites: [
        "Computability theory and Kolmogorov complexity. A good fit for a logician.",
      ],
    },
    {
      id: "imprecise-regret",
      title: "Regret bounds for agents with imprecise beliefs",
      mentors: [{ name: "Mentor H", affiliation: "Example Institute", role: "Research fellow" }],
      summary: "An agent describes its uncertainty with a set of probability distributions. How well can it act when the true environment lies outside that set?",
      categories: ["agents"],
      areas: ["Learning-theoretic agenda", "Bounded agents"],
      hours: 15,
      involvement: "Work together (5+ hours/week)",
      team: "2 mentees",
      location: "Cambridge or online",
      inCambridge: true,
      online: true,
      recent: true,
      about: [
        "Regret measures how much reward an agent loses compared with a benchmark. Many bounds assume that one of the agent’s models describes the environment exactly.",
        "Work with your mentor on a setting where the agent knows only one property of the environment. You’ll take responsibility for proving a bound in a special case.",
      ],
      prerequisites: [
        "Measure-theoretic probability and some online learning or bandit theory.",
      ],
    },
    {
      id: "logical-induction-budget",
      title: "Logical induction on a budget",
      mentors: [{ name: "Mentor I", affiliation: "Example University", role: "PhD student" }],
      summary: "Study how restricting the traders in a prediction market changes the time it takes to assign probabilities to mathematical statements.",
      categories: ["agents"],
      areas: ["Logical induction", "Bounded agents"],
      hours: 6,
      involvement: "Guidance (1+ hour/week)",
      team: "1–2 mentees",
      location: "Cambridge",
      inCambridge: true,
      online: false,
      recent: false,
      about: [
        "In a logical induction market, a share pays out if a mathematical statement turns out to be true. Traders can make money when prices violate relationships between statements.",
        "Choose a class of traders with limited computing power. Work out how quickly the market can update its prices and which guarantees still hold.",
      ],
      prerequisites: [
        "A background in logic and basic complexity theory is enough to start.",
      ],
    },
    {
      id: "rare-event-estimates",
      title: "Estimating rare events from network weights",
      host: "Example Lab",
      teamLed: true,
      mentors: [],
      summary: "An event occurs once in a trillion inputs. Can you estimate its probability from the network’s weights and check the answer on a model you can solve exactly?",
      categories: ["estimation"],
      areas: ["Heuristic arguments", "Low-probability estimation"],
      hours: 20,
      involvement: "Detailed guidance (2+ hours/week)",
      team: "3 mentees",
      location: "Online",
      inCambridge: false,
      online: true,
      recent: true,
      about: [
        "Design a small network and an input distribution for which you can calculate the exact probability of a rare output. That calculation gives you a way to check an estimate even when you never see the event in a sample.",
        "Implement a method that reads the weights and look for cases where it systematically overestimates or underestimates the risk.",
      ],
      prerequisites: [
        "Probability theory and the ability to write careful numerical experiments.",
      ],
    },
    {
      id: "belief-state-geometry",
      title: "Belief states in sequence models",
      mentors: [{ name: "Mentor J", affiliation: "Example Lab", role: "Researcher" }],
      summary: "Work out which hidden states a model must distinguish to predict a sequence. Look for the resulting geometry in a trained network.",
      categories: ["interp"],
      areas: ["Computational mechanics", "World models"],
      hours: 10,
      involvement: "Guidance (1+ hour/week)",
      team: "2–3 mentees",
      location: "Cambridge or online",
      inCambridge: true,
      online: true,
      recent: false,
      about: [
        "After each observation of a hidden Markov process, the best predictor updates a probability distribution over hidden states. The set of distributions it can reach sometimes forms a fractal.",
        "Derive that set for a new family of processes. If time permits, check whether the geometry you predicted appears inside a trained sequence model.",
      ],
      prerequisites: [
        "You should know how to work with Markov chains. We’ll use linear algebra and basic information theory.",
      ],
    },
    {
      id: "superposition-identifiability",
      title: "When does superposition have a unique explanation?",
      mentors: [{ name: "Mentor K", affiliation: "Example University", role: "Postdoc" }],
      summary: "Several sets of sparse features can explain the same neural activations. Find conditions under which the data pick out just one set.",
      categories: ["interp"],
      areas: ["Superposition", "Sparse coding"],
      hours: 8,
      involvement: "Guidance (1+ hour/week)",
      team: "1–2 mentees",
      location: "Online",
      inCambridge: false,
      online: true,
      recent: false,
      about: [
        "If two dictionaries explain the same activations, they may lead researchers to different conclusions about what a neuron represents.",
        "Find a uniqueness theorem in sparse coding and translate its assumptions into claims about neural activations. Pay particular attention to which features tend to occur together.",
      ],
      prerequisites: [
        "Linear algebra and high-dimensional probability.",
      ],
    },
  ],
};
