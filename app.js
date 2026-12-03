function getRandomValue(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getBarStyle(health) {
  const clamped = Math.max(0, health);
  let backgroundColor = "#00a876";
  if (clamped <= 25) {
    backgroundColor = "#d32f2f";
  } else if (clamped <= 50) {
    backgroundColor = "#f57c00";
  }
  return {
    width: clamped + "%",
    backgroundColor,
  };
}

const app = Vue.createApp({
  data() {
    return {
      playerHealth: 100,
      monsterHealth: 100,
      currentRound: 0,
      specialAttackCooldown: 2,
      healCooldown: 0,
      winner: null,
      monsterEffect: "",
      playerEffect: "",
      monsterPopup: null,
      playerPopup: null,
      effectTimers: {},
    };
  },

  computed: {
    monsterBarStyle() {
      return getBarStyle(this.monsterHealth);
    },

    playerBarStyle() {
      return getBarStyle(this.playerHealth);
    },

    displayMonsterHealth() {
      return Math.max(0, this.monsterHealth);
    },

    displayPlayerHealth() {
      return Math.max(0, this.playerHealth);
    },

    isMonsterEnraged() {
      return this.monsterHealth > 0 && this.monsterHealth <= 40;
    },

    mayUseSpecialAttack() {
      return this.specialAttackCooldown > 0;
    },

    mayUseHeal() {
      return this.healCooldown > 0 || this.playerHealth >= 100;
    },
  },

  watch: {
    playerHealth(value) {
      if (value <= 0 && this.monsterHealth <= 0) {
        this.winner = "draw";
      } else if (value <= 0) {
        this.winner = "monster";
      }
    },
    monsterHealth(value) {
      if (value <= 0 && this.playerHealth <= 0) {
        this.winner = "draw";
      } else if (value <= 0) {
        this.winner = "player";
      }
    },
  },

  methods: {
    startGame() {
      this.playerHealth = 100;
      this.monsterHealth = 100;
      this.winner = null;
      this.currentRound = 0;
      this.specialAttackCooldown = 2;
      this.healCooldown = 0;
      this.monsterEffect = "";
      this.playerEffect = "";
      this.monsterPopup = null;
      this.playerPopup = null;
    },

    triggerEffect(target, effectClass, popupText, popupType) {
      const effectKey = target + "Effect";
      const popupKey = target + "Popup";

      clearTimeout(this.effectTimers[target]);
      this[effectKey] = "";
      this[popupKey] = null;

      this.$nextTick(() => {
        this[effectKey] = effectClass;
        this[popupKey] = {
          id: Date.now() + Math.random(),
          text: popupText,
          type: popupType,
        };
        this.effectTimers[target] = setTimeout(() => {
          this[effectKey] = "";
          this[popupKey] = null;
        }, 550);
      });
    },

    advanceTurn() {
      this.currentRound++;
      if (this.specialAttackCooldown > 0) {
        this.specialAttackCooldown--;
      }
      if (this.healCooldown > 0) {
        this.healCooldown--;
      }
    },

    dealPlayerDamage(min, max) {
      let damage = getRandomValue(min, max);
      const isCrit = Math.random() < 0.2;
      if (isCrit) {
        damage = Math.round(damage * 1.5);
      }
      this.monsterHealth -= damage;
      this.triggerEffect(
        "monster",
        "is-hit",
        isCrit ? `-${damage} CRIT!` : `-${damage}`,
        isCrit ? "popup--crit" : "popup--damage"
      );
    },

    attackMonster() {
      this.advanceTurn();
      this.dealPlayerDamage(6, 12);
      if (this.monsterHealth > 0) {
        this.attackPlayer();
      }
    },

    specialAttackMonster() {
      if (this.mayUseSpecialAttack) return;
      this.advanceTurn();
      this.specialAttackCooldown = 3;
      this.dealPlayerDamage(14, 24);
      if (this.monsterHealth > 0) {
        this.attackPlayer();
      }
    },

    healPlayer() {
      if (this.mayUseHeal) return;
      this.advanceTurn();
      this.healCooldown = 2;
      const rawHeal = getRandomValue(12, 22);
      const actualHeal = Math.min(rawHeal, 100 - this.playerHealth);
      this.playerHealth += actualHeal;
      this.triggerEffect("player", "is-healed", `+${actualHeal}`, "popup--heal");
      this.attackPlayer();
    },

    attackPlayer() {
      const min = this.isMonsterEnraged ? 10 : 7;
      const max = this.isMonsterEnraged ? 18 : 13;
      const attackValue = getRandomValue(min, max);
      this.playerHealth -= attackValue;
      setTimeout(() => {
        if (!this.winner || this.playerHealth <= 0) {
          this.triggerEffect(
            "player",
            "is-hit",
            `-${attackValue}`,
            "popup--damage"
          );
        }
      }, 120);
    },

    surrender() {
      this.winner = "monster";
    },
  },
});

app.mount("#game");
