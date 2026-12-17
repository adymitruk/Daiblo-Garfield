/**
 * Character Purpose, Click-Through Dialogs & Level Quests (WFL3)
 * Drives Odie, Arlene, Binky, and Jon conversations, quest tracking, and maze gate seals.
 */

(function (global) {
  const DialogQuestSystem = {
    activeNpc: null,
    pageIdx: 0,
    pages: [],
    charProgress: 0,
    _lastCharTick: 0,
    focusedQuestId: null,

    startDialog(npc, state, callbacks = {}) {
      if (!npc) return;
      this.activeNpc = npc;
      this.pageIdx = 0;

      const quest = state.quests ? state.quests.find((q) => q.id === npc.questId) : null;
      const isCompleted = quest && ReadModels.QuestView.completedQuestIds.includes(quest.id);
      const isAccepted = quest && ReadModels.QuestView.activeQuests.some((q) => q.id === quest.id);
      const prog = quest ? (ReadModels.QuestView.objectiveProgress[quest.id] || 0) : 0;
      const canTurnIn = quest && isAccepted && !isCompleted && prog >= quest.target;

      if (isCompleted && npc.afterLines && npc.afterLines.length) {
        this.pages = npc.afterLines.slice();
      } else if (canTurnIn && npc.turnInLines && npc.turnInLines.length) {
        this.pages = npc.turnInLines.slice();
      } else if (isAccepted && npc.reminderLines && npc.reminderLines.length) {
        this.pages = npc.reminderLines.slice();
      } else {
        this.pages = (npc.lines || ['...']).slice();
      }

      this._emitDialogStep();
      this._renderModal(state, callbacks);
      const modal = document.getElementById('dialog-modal');
      if (modal) modal.classList.remove('hidden');
      ReadModels.DialogView.open = true;
      ReadModels.SessionView.paused = true;
    },

    _emitDialogStep() {
      if (!this.activeNpc) return;
      CommandHandler.dispatch('AdvanceNPCDialog', {
        dialogStepId: `DLG-${Date.now().toString(36)}`,
        npcId: this.activeNpc.id,
        npcName: this.activeNpc.name,
        npcRole: this.activeNpc.role,
        pageNum: this.pageIdx + 1,
        lineText: this.pages[this.pageIdx] || ''
      });
    },

    advance(state, callbacks = {}) {
      if (!this.activeNpc) return;
      if (this.pageIdx < this.pages.length - 1) {
        this.pageIdx += 1;
        this._emitDialogStep();
        this._renderModal(state, callbacks);
        return;
      }

      // Final page action
      const npc = this.activeNpc;
      const quest = state.quests ? state.quests.find((q) => q.id === npc.questId) : null;
      const isCompleted = quest && ReadModels.QuestView.completedQuestIds.includes(quest.id);
      const isAccepted = quest && ReadModels.QuestView.activeQuests.some((q) => q.id === quest.id);
      const prog = quest ? (ReadModels.QuestView.objectiveProgress[quest.id] || 0) : 0;

      if (quest && !isAccepted && !isCompleted) {
        this.acceptQuest(quest);
        if (callbacks.onQuestAccepted) callbacks.onQuestAccepted(quest);
      } else if (quest && isAccepted && !isCompleted && prog >= quest.target) {
        this.completeQuest(quest, state, callbacks);
      }
      this.close(callbacks);
    },

    close(callbacks = {}) {
      this.activeNpc = null;
      ReadModels.DialogView.open = false;
      const modal = document.getElementById('dialog-modal');
      if (modal) modal.classList.add('hidden');
      ReadModels.SessionView.paused = false;
      this.renderQuestTracker();
      if (callbacks.onClose) callbacks.onClose();
    },

    acceptQuest(quest) {
      if (!quest) return;
      CommandHandler.dispatch('AcceptLevelQuest', {
        questId: quest.id,
        npcId: quest.npcId || '',
        questTitle: quest.title,
        objectiveTarget: quest.target,
        rewardSummary: quest.rewardSummary
      });
      this.focusedQuestId = quest.id;
      this.renderQuestTracker();
    },

    recordProgress(quest, deltaOrAbs, propTag, state, callbacks = {}) {
      if (!quest) return;
      // Auto-accept main/world quest if player encounters objective directly first
      if (!ReadModels.QuestView.activeQuests.some((q) => q.id === quest.id)) {
        this.acceptQuest(quest);
      }
      if (ReadModels.QuestView.completedQuestIds.includes(quest.id)) return;

      const cur = ReadModels.QuestView.objectiveProgress[quest.id] || 0;
      const next = Math.min(quest.target, cur + deltaOrAbs);
      if (next === cur) return;

      CommandHandler.dispatch('RecordQuestProgress', {
        progressId: `PRG-${Date.now().toString(36)}`,
        questId: quest.id,
        progressVal: next,
        propTag: propTag || 'OBJECTIVE'
      });

      if (callbacks.onProgressToast) {
        callbacks.onProgressToast(`${quest.title}: ${next}/${quest.target}`);
      }

      if (next >= quest.target && quest.autoComplete) {
        this.completeQuest(quest, state, callbacks);
      }
      this.renderQuestTracker();
    },

    completeQuest(quest, state, callbacks = {}) {
      if (!quest || ReadModels.QuestView.completedQuestIds.includes(quest.id)) return;
      CommandHandler.dispatch('CompleteQuest', {
        completionId: `CMP-${Date.now().toString(36)}`,
        questId: quest.id,
        gateId: quest.unlockGateId || 'NONE',
        unlockKey: `${quest.id}-SIGIL`
      });

      if (quest.unlockGateId) {
        CommandHandler.dispatch('UnlockMazeGate', {
          unlockId: `ULK-${Date.now().toString(36)}`,
          gateId: quest.unlockGateId,
          unlockReason: `Quest ${quest.id} Completed`
        });
      }
      if (callbacks.onQuestCompleted) callbacks.onQuestCompleted(quest);
      this.renderQuestTracker();
    },

    _renderModal(state, callbacks) {
      const nameEl = document.getElementById('dlg-npc-name');
      const roleEl = document.getElementById('dlg-npc-role');
      const textEl = document.getElementById('dlg-line-text');
      const pageEl = document.getElementById('dlg-page-pill');
      const btnNext = document.getElementById('btn-dlg-next');
      const questBox = document.getElementById('dlg-quest-box');
      const portraitCanvas = document.getElementById('dlg-portrait');

      const npc = this.activeNpc;
      if (!npc) return;

      const retriggerAnim = (el, cls) => {
        if (!el) return;
        el.classList.remove(cls);
        void el.offsetWidth;
        el.classList.add(cls);
      };

      if (nameEl) nameEl.textContent = npc.name;
      if (roleEl) roleEl.textContent = npc.role;
      if (textEl) {
        textEl.textContent = this.pages[this.pageIdx] || '';
        retriggerAnim(textEl, 'anim-line');
      }
      if (pageEl) pageEl.textContent = `Page ${this.pageIdx + 1} / ${this.pages.length}`;

      if (portraitCanvas && typeof CHAR_SPRITES !== 'undefined') {
        const pctx = portraitCanvas.getContext('2d');
        pctx.clearRect(0, 0, portraitCanvas.width, portraitCanvas.height);
        if (typeof drawCharacterSprite === 'function') {
          drawCharacterSprite(pctx, npc.spriteKey, portraitCanvas.width / 2, portraitCanvas.height - 6, 0, 0, 82, 1, false);
        } else {
          const sheet = CHAR_SPRITES[npc.spriteKey];
          if (sheet && sheet.canvas) {
            const cw = sheet.cellW || sheet.frameWidth || 64;
            const ch = sheet.cellH || sheet.frameHeight || 64;
            pctx.drawImage(sheet.canvas, 0, 0, cw, ch, 6, 4, portraitCanvas.width - 12, portraitCanvas.height - 8);
          }
        }
        retriggerAnim(portraitCanvas, 'anim-pop');
      }

      const quest = state.quests ? state.quests.find((q) => q.id === npc.questId) : null;
      const isLastPage = this.pageIdx >= this.pages.length - 1;
      const isCompleted = quest && ReadModels.QuestView.completedQuestIds.includes(quest.id);
      const isAccepted = quest && ReadModels.QuestView.activeQuests.some((q) => q.id === quest.id);
      const prog = quest ? (ReadModels.QuestView.objectiveProgress[quest.id] || 0) : 0;

      if (questBox) {
        if (quest && isLastPage && !isCompleted) {
          questBox.classList.remove('hidden');
          questBox.innerHTML = `
            <div class="dlg-q-title">${prog >= quest.target ? '🌟 Ready to Complete!' : '📜 Quest Offer'}: ${quest.title}</div>
            <div class="dlg-q-desc">${quest.desc}</div>
            <div class="dlg-q-rew">Reward: ${quest.rewardSummary}</div>
          `;
          retriggerAnim(questBox, 'anim-pop');
        } else {
          questBox.classList.add('hidden');
        }
      }

      if (btnNext) {
        if (!isLastPage) btnNext.textContent = 'Next ▶ [Space / F]';
        else if (quest && !isAccepted && !isCompleted) btnNext.textContent = `Accept Quest ▶`;
        else if (quest && isAccepted && !isCompleted && prog >= quest.target) btnNext.textContent = 'Complete & Unseal Gate!';
        else btnNext.textContent = 'Continue';
        btnNext.onclick = () => this.advance(state, callbacks);
      }

      const btnClose = document.getElementById('btn-dlg-close');
      if (btnClose) btnClose.onclick = () => this.close(callbacks);
    },

    renderQuestTracker(levelQuests = null) {
      const box = document.getElementById('quest-tracker-list');
      if (!box) return;
      const qView = ReadModels.QuestView;
      const list = levelQuests || this._currentLevelQuests || [];
      if (levelQuests) this._currentLevelQuests = levelQuests;

      box.innerHTML = list.map((q) => {
        const done = qView.completedQuestIds.includes(q.id);
        const active = qView.activeQuests.some((a) => a.id === q.id);
        const prog = qView.objectiveProgress[q.id] || 0;
        const statusCls = done ? 'q-done' : active ? 'q-active' : 'q-avail';
        const focused = this.focusedQuestId === q.id ? 'q-focus' : '';
        return `
          <div class="quest-row ${statusCls} ${focused}" data-qid="${q.id}">
            <span class="q-mark">${done ? '✓' : active ? '◆' : '!'}</span>
            <span class="q-name">${q.title}</span>
            <span class="q-prog">${done ? 'CLEARED' : active ? `${prog}/${q.target}` : 'Talk to NPC'}</span>
          </div>
        `;
      }).join('');

      box.querySelectorAll('.quest-row').forEach((row) => {
        row.onclick = () => {
          this.focusedQuestId = row.dataset.qid;
          this.renderQuestTracker();
        };
      });
    }
  };

  global.DialogQuestSystem = DialogQuestSystem;
})(window);
