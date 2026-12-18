document.addEventListener("DOMContentLoaded", () => {
  const storageKey = "mai-governance-demo-v1";
  const defaultState = {
    members: [],
    currentMemberId: null,
    proposals: [
      {
        id: "proposal-public-audits",
        title: "Publish a quarterly public systems audit",
        description:
          "Create a plain-language report of community decisions, their outcomes, and the assumptions behind them.",
        author: "Founding proposal",
        votes: {},
      },
      {
        id: "proposal-community-forum",
        title: "Host a monthly community forum",
        description:
          "Set aside time for members to discuss proposals and share concerns before voting.",
        author: "Founding proposal",
        votes: {},
      },
    ],
  };

  const status = document.querySelector("#dao-status");
  const memberCount = document.querySelector("#member-count");
  const memberRoster = document.querySelector("#member-roster");
  const memberSignedIn = document.querySelector("#member-signed-in");
  const memberName = document.querySelector("#member-name");
  const signupForm = document.querySelector("#signup-form");
  const proposalFields = document.querySelector("#proposal-fields");
  const proposalSignupHint = document.querySelector("#proposal-signup-hint");
  const proposalForm = document.querySelector("#proposal-form");
  const proposalList = document.querySelector("#proposal-list");
  const proposalCount = document.querySelector("#proposal-count");

  const scrollToSection = (selector) => {
    const target = document.querySelector(selector);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  document.querySelector(".nav-cta")?.addEventListener("click", () => scrollToSection("#dao"));
  document.querySelector(".primary-btn")?.addEventListener("click", () => scrollToSection("#dao"));
  document.querySelector(".secondary-btn")?.addEventListener("click", () => scrollToSection("#framework"));

  const showStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  };

  const loadState = () => {
    try {
      const savedState = localStorage.getItem(storageKey);
      if (!savedState) return defaultState;

      const parsedState = JSON.parse(savedState);
      if (
        !parsedState ||
        !Array.isArray(parsedState.members) ||
        !Array.isArray(parsedState.proposals)
      ) {
        throw new Error("Saved governance data has an unexpected format.");
      }

      return {
        members: parsedState.members,
        currentMemberId: parsedState.currentMemberId ?? null,
        proposals: parsedState.proposals,
      };
    } catch (error) {
      showStatus(
        error instanceof SyntaxError
          ? "Saved demo data could not be read. Clear this site's browser data to start fresh."
          : "Browser storage is unavailable or invalid. Your changes may not be saved.",
        true,
      );
      return defaultState;
    }
  };

  let state = loadState();

  const persist = (nextState) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextState));
      state = nextState;
      showStatus("Your change was saved in this browser.");
      render();
      return true;
    } catch {
      showStatus(
        "This browser could not save your change. Check that site storage is enabled and has space.",
        true,
      );
      return false;
    }
  };

  const makeId = (prefix) =>
    `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

  const createElement = (tagName, className, text) => {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  const activeMember = () =>
    state.members.find((member) => member.id === state.currentMemberId) ?? null;

  const renderMembers = () => {
    memberCount.textContent = String(state.members.length);
    memberRoster.replaceChildren();

    const heading = createElement("h4", "", "Recent members");
    memberRoster.append(heading);

    if (!state.members.length) {
      memberRoster.append(
        createElement("p", "empty-message", "Be the first to join this local community."),
      );
      return;
    }

    state.members
      .slice(-4)
      .reverse()
      .forEach((member) => {
        memberRoster.append(createElement("span", "member-chip", member.name));
      });
  };

  const renderProposals = () => {
    proposalList.replaceChildren();
    proposalCount.textContent = `${state.proposals.length} ${
      state.proposals.length === 1 ? "proposal" : "proposals"
    }`;

    if (!state.proposals.length) {
      proposalList.append(
        createElement("p", "empty-message", "No proposals yet. Members can start the discussion."),
      );
      return;
    }

    state.proposals.forEach((proposal) => {
      const card = createElement("article", "proposal-card");
      const title = createElement("h4", "", proposal.title);
      const description = createElement("p", "proposal-description", proposal.description);
      const byline = createElement("p", "proposal-byline", `Proposed by ${proposal.author}`);
      const voteValues = Object.values(proposal.votes ?? {});
      const support = voteValues.filter((vote) => vote === "support").length;
      const oppose = voteValues.filter((vote) => vote === "oppose").length;
      const results = createElement("p", "vote-results");
      results.append(
        createElement("strong", "", String(support)),
        document.createTextNode(" support · "),
        createElement("strong", "", String(oppose)),
        document.createTextNode(" oppose"),
      );

      card.append(title, description, byline, results);

      const member = activeMember();
      const existingVote = member ? proposal.votes?.[member.id] : null;
      if (existingVote) {
        card.append(
          createElement(
            "p",
            "vote-confirmation",
            `Your vote: ${existingVote === "support" ? "support" : "oppose"}`,
          ),
        );
      } else if (member) {
        const actions = createElement("div", "vote-actions");
        [
          ["support", "Support"],
          ["oppose", "Oppose"],
        ].forEach(([vote, label]) => {
          const button = createElement("button", "vote-button", label);
          button.type = "button";
          button.addEventListener("click", () => castVote(proposal.id, vote));
          actions.append(button);
        });
        card.append(actions);
      } else {
        card.append(createElement("p", "form-note", "Join to cast a vote."));
      }

      proposalList.append(card);
    });
  };

  const render = () => {
    const member = activeMember();
    renderMembers();
    renderProposals();
    signupForm.hidden = Boolean(member);
    memberSignedIn.hidden = !member;
    memberName.textContent = member ? member.name : "";
    proposalFields.disabled = !member;
    proposalSignupHint.hidden = Boolean(member);
  };

  const castVote = (proposalId, vote) => {
    const member = activeMember();
    if (!member || !["support", "oppose"].includes(vote)) return;

    const proposal = state.proposals.find((item) => item.id === proposalId);
    if (!proposal || proposal.votes?.[member.id]) return;

    const nextState = {
      ...state,
      proposals: state.proposals.map((item) =>
        item.id === proposalId
          ? { ...item, votes: { ...item.votes, [member.id]: vote } }
          : item,
      ),
    };
    persist(nextState);
  };

  signupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(signupForm);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();

    if (name.length < 2) {
      showStatus("Please enter a display name with at least two characters.", true);
      return;
    }

    if (state.members.some((member) => member.email === email)) {
      showStatus("That email is already registered in this browser.", true);
      return;
    }

    const member = { id: makeId("member"), name, email };
    if (persist({ ...state, members: [...state.members, member], currentMemberId: member.id })) {
      signupForm.reset();
    }
  });

  document.querySelector("#leave-membership").addEventListener("click", () => {
    persist({ ...state, currentMemberId: null });
  });

  proposalForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const member = activeMember();
    if (!member) {
      showStatus("Join the community before submitting a proposal.", true);
      return;
    }

    const formData = new FormData(proposalForm);
    const title = String(formData.get("title") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    if (title.length < 5 || description.length < 10) {
      showStatus("Add a longer title and a little more detail to your proposal.", true);
      return;
    }

    const proposal = {
      id: makeId("proposal"),
      title,
      description,
      author: member.name,
      votes: {},
    };
    if (persist({ ...state, proposals: [proposal, ...state.proposals] })) {
      proposalForm.reset();
    }
  });

  render();
});
