import { GeneralUtil } from "../GeneralUtil.mjs";
import { LogUtil } from "../LogUtil.mjs";
import { SettingsUtil } from "../SettingsUtil.mjs";
import { getSettings } from "../../constants/Settings.mjs";
import { MODULE_ID } from "../../constants/General.mjs";
import { HOOKS_CRLNGN } from "../../constants/Hooks.mjs";
import { CarouselTransforms } from "./CarouselTransforms.mjs";
import { CarouselInteraction } from "./CarouselInteraction.mjs";
import { CarouselCombatWrappers } from "./CarouselCombatWrappers.mjs";

/**
 * Manages an infinite carousel for the combat tracker
 * Uses continuous scroll position with momentum physics for smooth navigation
 */
export class CombatCarousel {
  static #state = {
    allCombatantIds: [],
    containerWidth: 0,
    visibleCount: 0,
    scrollX: 0,
    velocity: 0,
    isDragging: false,
    lastPointerX: 0,
    lastDelta: 0,
    lastTime: 0,
    isAnimating: false,
    targetScrollX: null,
    dragStartX: 0,
    totalDragDistance: 0,
  };

  static #STEP = 0;
  static #TRACK = 0;
  static #resizeObserver = null;
  static #scale = 1;
  static #initialized = false;
  static #trackerWidth = 0;
  static #skipNextCenter = false;
  static #boundWindowResize = null;
  static #sidebarHookId = null;
  static #sidebarWidthHookId = null;
  static #previousCombatantIds = [];
  static #imageCache = new Map();
  static #noTrackedResourceWarned = false;

  static get state() {
    return CombatCarousel.#state;
  }

  static set scale(value) {
    CombatCarousel.#scale = value ?? 1;
  }

  static get scale() {
    return CombatCarousel.#scale;
  }

  /**
   * Get config object for sub-modules
   */
  static #getConfig = () => ({
    STEP: CombatCarousel.#STEP,
    TRACK: CombatCarousel.#TRACK,
    trackerWidth: CombatCarousel.#trackerWidth,
    getCurrentScale: CombatCarousel.#getCurrentScale,
    updateTransforms: () => CarouselTransforms.updateTransforms(CombatCarousel.#state, CombatCarousel.#getConfig()),
    skipNextCenter: CombatCarousel.#skipNextCenter,
    setSkipNextCenter: (val) => { CombatCarousel.#skipNextCenter = val; }
  });

  /**
   * Initialize the infinite carousel system
   * @param {HTMLElement} combatPopout - The combat popout element
   */
  static init = (combatPopout) => {
    const tracker = combatPopout?.querySelector('.combat-tracker');
    if (!tracker) return;

    CombatCarousel.#disableSortable(combatPopout);

    if (CombatCarousel.#initialized) {
      CombatCarousel.#refreshCombatants(tracker);
      CarouselInteraction.ensureDragListeners(tracker, CombatCarousel.#state, CombatCarousel.#getConfig());
      CombatCarousel.centerOnActive(true);
      return;
    }

    CombatCarousel.#recalculateState(tracker);
    CombatCarousel.#calculateTrackConstants();
    CombatCarousel.#buildDOM(tracker);
    CarouselInteraction.initDragListeners(tracker, CombatCarousel.#state, CombatCarousel.#getConfig());
    CombatCarousel.#initResizeObserver(combatPopout);
    CombatCarousel.#initialized = true;

    CombatCarousel.centerOnActive(false);
  }

  /**
   * Cache current combatant images before re-render to prevent blinking.
   */
  static cacheImages = () => {
    const tracker = document.querySelector('#combat-popout .combat-tracker');
    if (!tracker) return;

    const currentIds = new Set();
    const combatants = tracker.querySelectorAll('li.combatant[data-combatant-id]:not(.crlngn-clone)');
    combatants.forEach(combatant => {
      const id = combatant.dataset.combatantId;
      const img = combatant.querySelector('.token-image');
      if (!id || !img) return;
      currentIds.add(id);
      if (img.complete && img.naturalWidth > 0) {
        CombatCarousel.#imageCache.set(id, img);
      } else if (!CombatCarousel.#imageCache.has(id)) {
        img.addEventListener('load', () => {
          CombatCarousel.#imageCache.set(id, img);
        }, { once: true });
      }
    });

    for (const id of CombatCarousel.#imageCache.keys()) {
      if (!currentIds.has(id)) CombatCarousel.#imageCache.delete(id);
    }
  }

  /**
   * Restore cached images to prevent loading blink after re-render.
   * Runs before groups are flattened, so it also reaches cards still nested
   * inside system group rows and cards parked in the hidden group holder.
   */
  static restoreImages = (tracker) => {
    if (CombatCarousel.#imageCache.size === 0) return;

    const combatants = tracker.querySelectorAll('li.combatant[data-combatant-id]:not(.crlngn-clone)');
    combatants.forEach(combatant => {
      const id = combatant.dataset.combatantId;
      const cachedImg = CombatCarousel.#imageCache.get(id);
      if (cachedImg) {
        const newImg = combatant.querySelector('.token-image');
        if (newImg) {
          newImg.replaceWith(cachedImg);
        }
      }
    });
  }

  /**
   * Disable external Sortable.js drag behavior on the combat popout.
   * Native drag starts are blocked once per popout. Systems such as PF2e also
   * attach a Sortable instance to the tracker list on every GM render, and
   * Sortable clears the inline transform of any card that receives a
   * mousedown/mouseup, which throws the card out of its carousel position.
   * Sortable stores its instance on the list element under an expando key
   * prefixed with "Sortable", so it is looked up there and switched off after
   * each render instead of destroyed, because the system destroys it itself
   * before creating the next one
   */
  static #disableSortable = (combatPopout) => {
    if (!combatPopout.dataset.crlngnDragDisabled) {
      combatPopout.dataset.crlngnDragDisabled = 'true';
      combatPopout.addEventListener('dragstart', (e) => {
        if (e.target.closest('.combat-tracker')) {
          e.preventDefault();
        }
      }, true);
    }

    const tracker = combatPopout.querySelector('.combat-tracker');
    if (!tracker) return;
    const sortableKey = Object.keys(tracker).find(key => key.startsWith('Sortable'));
    const sortable = sortableKey ? tracker[sortableKey] : null;
    if (typeof sortable?.option === 'function' && !sortable.option('disabled')) {
      sortable.option('disabled', true);
      LogUtil.log("CombatCarousel - disabled system Sortable instance on tracker");
    }
  }

  /**
   * Register libWrapper wrappers for Combat prototype methods
   */
  static registerCombatWrappers = () => {
    CarouselCombatWrappers.init({
      getState: () => CombatCarousel.#state,
      getConfig: CombatCarousel.#getConfig,
      isInitialized: () => CombatCarousel.#initialized,
      setSkipNextCenter: (val) => { CombatCarousel.#skipNextCenter = val; },
      syncGroupRepresentative: CombatCarousel.syncGroupRepresentative,
      refreshGroupBadges: CombatCarousel.refreshGroupBadges
    });
    CarouselCombatWrappers.registerCombatWrappers();
  }

  /**
   * Check if popout render should be suppressed
   */
  static shouldSuppressPopoutRender = () => {
    return CarouselCombatWrappers.shouldSuppressPopoutRender();
  }

  /**
   * Adjust the tracker width - public method for re-render size correction
   */
  static adjustTrackerWidth = (tracker) => {
    if (!tracker) return;

    const state = CombatCarousel.#state;
    if (state.visibleCount === 0) {
      CombatCarousel.#recalculateState(tracker);
    }

    const scale = CombatCarousel.#getCurrentScale();
    const baseFontSize = 16;
    const cardWidth = 5.5 * baseFontSize * scale;
    const gap = 0.5 * baseFontSize * scale;
    const trackerWidth = (state.visibleCount * cardWidth) + ((state.visibleCount - 1) * gap);

    tracker.style.width = `${trackerWidth}px`;
    tracker.style.minWidth = `${trackerWidth}px`;
    CombatCarousel.#trackerWidth = trackerWidth;
  }

  /**
   * Refresh combatant list without full re-initialization
   */
  static #refreshCombatants = (tracker) => {
    const state = CombatCarousel.#state;
    const combatants = Array.from(tracker.querySelectorAll(':scope > li.combatant:not(.crlngn-clone)'));
    combatants.forEach(c => c.setAttribute('draggable', 'false'));
    const newIds = combatants.map(c => c.dataset.combatantId);
    const addedIds = newIds.filter(id => !CombatCarousel.#previousCombatantIds.includes(id));

    if (addedIds.length > 0) {
      const oldStep = CombatCarousel.#STEP;
      const oldIds = [...CombatCarousel.#previousCombatantIds];
      const oldTrackerWidth = CombatCarousel.#trackerWidth;
      state.allCombatantIds = newIds;

      CombatCarousel.#recalculateState(tracker);
      CombatCarousel.#calculateTrackConstants();
      CombatCarousel.adjustTrackerWidth(tracker);

      if (CarouselTransforms.shouldUseInfiniteWrap(state)) {
        tracker.classList.add('crlngn-infinite-carousel');
      } else {
        tracker.classList.remove('crlngn-infinite-carousel');
      }
      CarouselTransforms.updateTransforms(state, CombatCarousel.#getConfig());
      CombatCarousel.#addResourceBars(tracker);
      CombatCarousel.#animateNewCombatants(tracker, addedIds, oldIds, oldStep, oldTrackerWidth);
    } else {
      state.allCombatantIds = newIds;

      CombatCarousel.#recalculateState(tracker);
      CombatCarousel.#calculateTrackConstants();
      CombatCarousel.adjustTrackerWidth(tracker);

      if (CarouselTransforms.shouldUseInfiniteWrap(state)) {
        tracker.classList.add('crlngn-infinite-carousel');
      } else {
        tracker.classList.remove('crlngn-infinite-carousel');
      }
      CarouselTransforms.updateTransforms(state, CombatCarousel.#getConfig());
      CombatCarousel.#addResourceBars(tracker);
    }

    CombatCarousel.#previousCombatantIds = [...newIds];
  }

  /**
   * Animate newly added combatants with a two-phase effect
   */
  static #animateNewCombatants = (tracker, addedIds, oldIds, oldStep, oldTrackerWidth) => {
    const existingItems = tracker.querySelectorAll(':scope > li.combatant:not(.crlngn-clone)');
    const newTransforms = new Map();
    const state = CombatCarousel.#state;
    const useInfiniteWrap = CarouselTransforms.shouldUseInfiniteWrap(state);

    tracker.style.overflow = 'visible';

    addedIds.forEach(id => {
      const element = tracker.querySelector(`li.combatant[data-combatant-id="${id}"]`);
      if (!element) return;
      element.style.top = '-100%';
      element.style.opacity = '0';
      element.classList.add('crlngn-slide-down');
    });

    if (useInfiniteWrap) {
      const scale = CombatCarousel.#getCurrentScale();
      const baseFontSize = 16;
      const cardWidth = 5.5 * baseFontSize * scale;
      const oldContainerCenter = oldTrackerWidth / 2;
      const oldTrack = oldIds.length * oldStep;

      const oldScreenXMap = new Map();
      existingItems.forEach(el => {
        const id = el.dataset.combatantId;
        if (addedIds.includes(id)) return;
        newTransforms.set(id, el.style.transform);
        const oldIndex = oldIds.indexOf(id);
        if (oldIndex !== -1) {
          const itemX = oldIndex * oldStep;
          let pos = itemX - state.scrollX;
          if (oldIds.length >= 2) {
            const halfTrack = oldTrack / 2;
            if (pos < -halfTrack) pos += oldTrack;
            if (pos > halfTrack) pos -= oldTrack;
          }
          const screenX = oldContainerCenter + pos - (cardWidth / 2);
          oldScreenXMap.set(id, screenX);
          el.style.transform = `translateX(${screenX}px)`;
        }
      });

      requestAnimationFrame(() => {
        existingItems.forEach(el => {
          const id = el.dataset.combatantId;
          if (addedIds.includes(id)) return;
          const newTransform = newTransforms.get(id);
          if (!newTransform) return;
          const newXMatch = newTransform.match(/translateX\(([^)]+)px\)/);
          const newX = newXMatch ? parseFloat(newXMatch[1]) : 0;
          const oldX = oldScreenXMap.get(id) ?? newX;

          if (newX < oldX) {
            el.style.opacity = '0';
            el.style.transform = newTransform;
            setTimeout(() => { el.style.transition = 'opacity 0.2s ease-out'; el.style.opacity = ''; }, 50);
          } else {
            el.style.transition = 'transform 0.25s ease-out';
            el.style.transform = newTransform;
          }
        });

        setTimeout(() => {
          existingItems.forEach(el => {
            if (!addedIds.includes(el.dataset.combatantId)) {
              el.style.transition = '';
              el.style.opacity = '';
            }
          });

          CombatCarousel.#slideDownNewCombatants(tracker, addedIds);
        }, 250);
      });
    } else {
      requestAnimationFrame(() => {
        CombatCarousel.#slideDownNewCombatants(tracker, addedIds);
      });
    }
  }

  /**
   * Slide down newly added combatant elements into view
   */
  static #slideDownNewCombatants = (tracker, addedIds) => {
    addedIds.forEach(id => {
      const element = tracker.querySelector(`li.combatant[data-combatant-id="${id}"]`);
      if (!element) return;
      element.offsetHeight;
      element.style.transition = 'top 0.3s ease-out, opacity 0.3s ease-out';
      element.style.opacity = '';
      element.style.top = '0';
      element.addEventListener('transitionend', (e) => {
        if (e.propertyName !== 'top') return;
        element.classList.remove('crlngn-slide-down');
        element.style.transition = '';
        tracker.style.overflow = '';
      });
    });
  }

  /**
   * Clean up the carousel
   */
  static cleanup = () => {
    CombatCarousel.#cleanupResizeObserver();
    CarouselInteraction.stopAnimationLoop(CombatCarousel.#state);
    const combatPopout = document.querySelector('#combat-popout');
    const tracker = combatPopout?.querySelector('.combat-tracker');
    if (tracker) {
      CarouselInteraction.removeDragListeners(tracker);
    }
    CombatCarousel.#initialized = false;
    CombatCarousel.#trackerWidth = 0;
    CombatCarousel.#previousCombatantIds = [];
    CombatCarousel.#imageCache.clear();
  }

  /**
   * Reset initialization state to force full re-initialization on next render.
   * Also clears scroll and animation state so the next build starts clean,
   * which matters when the layout mode changes under an open popout
   */
  static resetInitialization = () => {
    const state = CombatCarousel.#state;
    CarouselInteraction.cancelScheduledSnap();
    CarouselInteraction.stopAnimationLoop(state);
    state.scrollX = 0;
    state.targetScrollX = null;
    state.velocity = 0;
    state.isAnimating = false;
    state.isDragging = false;

    CombatCarousel.#initialized = false;
    CombatCarousel.#trackerWidth = 0;
    CombatCarousel.#skipNextCenter = false;
    CombatCarousel.#previousCombatantIds = [];
  }

  /**
   * Flatten combatant groups for carousel display
   */
  static flattenCombatantGroups = (combatPopout) => {
    const tracker = combatPopout?.querySelector('.combat-tracker');
    if (!tracker) return;

    const groups = tracker.querySelectorAll('li.combatant-group, li[data-group-key]');
    if (groups.length > 0) {
      groups.forEach(group => {
        const childCombatants = group.querySelectorAll('.group-children > li.combatant');
        if (childCombatants.length === 0) return;

        const groupKey = group.dataset?.groupKey;
        childCombatants.forEach(combatant => {
          if (groupKey) {
            combatant.dataset.groupKey = groupKey;
          }
          tracker.insertBefore(combatant, group);
        });

        group.remove();
      });

      LogUtil.log("flattenCombatantGroups - flattened groups", [
        "groups flattened:", groups.length
      ]);
    }

    const nestedLists = tracker.querySelectorAll(':scope > div > ol.combat-tracker');
    if (nestedLists.length > 0) {
      nestedLists.forEach(ol => {
        const combatants = ol.querySelectorAll(':scope > li.combatant');
        combatants.forEach(combatant => {
          tracker.appendChild(combatant);
        });
      });
      tracker.querySelectorAll(':scope > div').forEach(wrapper => wrapper.remove());

      LogUtil.log("flattenCombatantGroups - flattened Daggerheart sections", [
        "nested lists:", nestedLists.length
      ]);
    }
  }

  /**
   * Collapse combatant groups into a single representative card when the grouping
   * setting is on. Membership comes from the data-group-key set by flattenCombatantGroups
   * and expanded state is shared with the system tracker through combat.expandedGroups,
   * so only systems that provide it (dnd5e) get grouping. Must run after any
   * defeated cards have been removed so counts reflect what the carousel shows.
   * Collapsed siblings are parked in a hidden holder instead of removed, with
   * their lazy images switched to eager so they load while hidden and
   * expanding the group does not blink
   * @param {HTMLElement} tracker - The combat tracker list element
   * @param {boolean} enabled - Whether the grouping setting is on
   */
  static applyCombatantGroups = (tracker, enabled) => {
    if (!tracker) return;

    tracker.querySelector(':scope > .crlngn-group-hidden')?.remove();

    const cards = Array.from(tracker.querySelectorAll(':scope > li.combatant:not(.crlngn-clone)'));
    cards.forEach(li => {
      li.classList.remove('crlngn-group-collapsed', 'crlngn-group-member');
      li.querySelector('.crlngn-group-toggle')?.remove();
    });

    if (!enabled) return;

    const expandedGroups = CombatCarousel.#getExpandedGroups();
    if (!expandedGroups) return;

    const groups = new Map();
    cards.forEach(li => {
      const key = li.dataset.groupKey;
      if (!key) return;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(li);
    });

    groups.forEach((members, key) => {
      if (members.length < 2) return;

      members.forEach((li, i) => {
        li.dataset.crlngnGroupIndex = `${i + 1}`;
        li.dataset.crlngnGroupSize = `${members.length}`;
      });
      const activeIndex = members.findIndex(li => li.classList.contains('active'));
      const label = CombatCarousel.#groupLabel(members);

      if (expandedGroups.has(key)) {
        members.forEach(li => li.classList.add('crlngn-group-member'));
        CombatCarousel.#addGroupToggle(members[0], key, label, true);
        return;
      }

      const representative = activeIndex === -1 ? members[0] : members[activeIndex];
      const holder = CombatCarousel.#getGroupHolder(tracker);
      members.forEach(li => {
        if (li === representative) return;
        const img = li.querySelector('img.token-image');
        if (img && img.loading === 'lazy') img.loading = 'eager';
        holder.appendChild(li);
      });
      representative.classList.add('crlngn-group-collapsed');
      CombatCarousel.#addGroupToggle(representative, key, label, false);
    });

    LogUtil.log("applyCombatantGroups", ["groups:", groups.size]);
  }

  /**
   * Badge text for a group: "current/size" while one member has the turn, otherwise the size
   * @param {HTMLElement[]} members - All cards of the group, visible or parked
   * @returns {string}
   */
  static #groupLabel = (members) => {
    const size = members.length;
    const active = members.find(li => li.classList.contains('active'));
    if (!active) return `${size}`;
    return `${active.dataset.crlngnGroupIndex ?? members.indexOf(active) + 1}/${size}`;
  }

  /**
   * Recompute badge labels from the current DOM without a re-render,
   * used after the turn wrappers move the active class themselves
   */
  static refreshGroupBadges = () => {
    const tracker = document.querySelector('#combat-popout .combat-tracker');
    if (!tracker) return;

    tracker.querySelectorAll(':scope > li.combatant > .crlngn-group-toggle').forEach(badge => {
      const key = badge.parentElement?.dataset.groupKey;
      if (!key) return;
      const members = Array.from(tracker.querySelectorAll(`li.combatant[data-group-key="${key}"]:not(.crlngn-clone)`));
      const count = badge.querySelector('.crlngn-group-count');
      if (count) count.textContent = CombatCarousel.#groupLabel(members);
    });
  }

  /**
   * When the turn moves to a combatant parked inside a collapsed group, swap it into
   * the place of the group's visible representative so index lookups and the turn
   * animation keep working while popout renders are suppressed
   * @param {string} combatantId - The combatant that now has the turn
   * @returns {boolean} Whether a swap happened
   */
  static syncGroupRepresentative = (combatantId) => {
    const tracker = document.querySelector('#combat-popout .combat-tracker');
    const holder = tracker?.querySelector(':scope > .crlngn-group-hidden');
    if (!holder) return false;

    const member = holder.querySelector(`li.combatant[data-combatant-id="${combatantId}"]`);
    if (!member) return false;

    const key = member.dataset.groupKey;
    const representative = tracker.querySelector(`:scope > li.combatant.crlngn-group-collapsed[data-group-key="${key}"]`);
    if (!representative) return false;

    representative.before(member);
    holder.appendChild(representative);

    member.classList.add('crlngn-group-collapsed');
    member.classList.toggle('crlngn-positioned', representative.classList.contains('crlngn-positioned'));
    member.style.transform = representative.style.transform;
    member.style.left = representative.style.left;
    member.style.position = representative.style.position;
    member.style.display = '';
    member.style.opacity = '';
    member.setAttribute('draggable', 'false');

    representative.classList.remove('crlngn-group-collapsed', 'active');
    representative.querySelector('.crlngn-advance-turn')?.remove();
    const badge = representative.querySelector(':scope > .crlngn-group-toggle');
    if (badge) member.appendChild(badge);

    if (representative.querySelector(':scope > .token-resource') && !member.querySelector(':scope > .token-resource')) {
      const resourceEl = document.createElement('div');
      resourceEl.className = 'token-resource';
      resourceEl.appendChild(Object.assign(document.createElement('span'), { className: 'resource' }));
      member.appendChild(resourceEl);
    }
    const combatant = game.combat?.combatants.get(combatantId);
    if (combatant) CombatCarousel.#updateResourceBarElement(member, combatant, true);

    const oldId = representative.dataset.combatantId;
    const state = CombatCarousel.#state;
    const index = state.allCombatantIds.indexOf(oldId);
    if (index !== -1) state.allCombatantIds[index] = combatantId;
    const prevIndex = CombatCarousel.#previousCombatantIds.indexOf(oldId);
    if (prevIndex !== -1) CombatCarousel.#previousCombatantIds[prevIndex] = combatantId;

    LogUtil.log("syncGroupRepresentative", ["group:", key, "from:", oldId, "to:", combatantId]);
    return true;
  }

  /**
   * Hidden container inside the tracker that keeps collapsed group members in the DOM
   * @param {HTMLElement} tracker - The combat tracker list element
   * @returns {HTMLElement}
   */
  static #getGroupHolder = (tracker) => {
    let holder = tracker.querySelector(':scope > .crlngn-group-hidden');
    if (!holder) {
      holder = document.createElement('div');
      holder.className = 'crlngn-group-hidden';
      holder.hidden = true;
      tracker.appendChild(holder);
    }
    return holder;
  }

  /**
   * Expanded-group state shared with the system combat tracker, if the system tracks it
   * @returns {Set<string>|null}
   */
  static #getExpandedGroups = () => {
    const combat = ui.combat?.viewed ?? game.combat;
    const expandedGroups = combat?.expandedGroups;
    return expandedGroups instanceof Set ? expandedGroups : null;
  }

  /**
   * Add the group badge button to a card. Clicking it toggles the group's expanded state
   * @param {HTMLElement} li - The card that carries the badge
   * @param {string} key - The group key
   * @param {string} label - Badge text: the group size, or "current/size" while the group has the turn
   * @param {boolean} expanded - Whether the group is currently expanded
   */
  static #addGroupToggle = (li, key, label, expanded) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `crlngn-group-toggle${expanded ? ' expanded' : ''}`;
    button.innerHTML = `<i class="fa-solid fa-user-group"></i><span class="crlngn-group-count">${label}</span>`;
    const tooltipKey = expanded ? 'CRLNGN_UI.combat.groupCollapse' : 'CRLNGN_UI.combat.groupExpand';
    button.setAttribute('data-tooltip', game.i18n.localize(tooltipKey));
    button.setAttribute('data-tooltip-direction', 'LEFT');
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      CombatCarousel.toggleCombatantGroup(key);
    });
    li.appendChild(button);
  }

  /**
   * Toggle a combatant group between collapsed and expanded, then re-render the
   * tracker. Rendering the sidebar tab also renders its popout, so the carousel
   * and the sidebar list stay in sync. The re-render is told not to re-center on
   * the active combatant, so the view stays where the user was looking
   * @param {string} key - The group key
   */
  static toggleCombatantGroup = (key) => {
    const expandedGroups = CombatCarousel.#getExpandedGroups();
    if (!expandedGroups) return;

    if (expandedGroups.has(key)) {
      expandedGroups.delete(key);
    } else {
      expandedGroups.add(key);
    }

    if (CombatCarousel.#initialized) {
      CombatCarousel.#skipNextCenter = true;
    }
    ui.combat?.render();
  }

  /**
   * Ensure every combatant li has a .token-resource element
   */
  static ensureResourceBars = (tracker) => {
    const SETTINGS = getSettings();
    const resourcePath = SettingsUtil.get(SETTINGS.carouselTrackedResource.tag);
    if (!resourcePath) {
      if (!CombatCarousel.#noTrackedResourceWarned) {
        CombatCarousel.#noTrackedResourceWarned = true;
        CombatCarousel.#promptConfigureResource();
      }
      return;
    }

    const combatantElements = tracker.querySelectorAll(':scope > li.combatant');
    combatantElements.forEach(element => {
      if (!element.querySelector(':scope > .token-resource')) {
        const resourceEl = document.createElement('div');
        resourceEl.className = 'token-resource';
        const resourceInner = document.createElement('span');
        resourceInner.className = 'resource';
        resourceEl.appendChild(resourceInner);
        element.appendChild(resourceEl);
      }
    });
  }

  /**
   * Show a dialog to configure the tracked resource with a select dropdown
   */
  static #promptConfigureResource = async () => {
    const SETTINGS = getSettings();
    if (!game.user?.isGM) return;

    const carouselWelcomeShown = SettingsUtil.get(SETTINGS.carouselWelcomeShown.tag);
    if (!carouselWelcomeShown) return;

    const TokenDocument = foundry.utils.getDocumentClass("Token");
    const attributes = TokenDocument.getTrackedAttributes();
    attributes.bar.forEach(a => a.push("value"));
    const choices = TokenDocument.getTrackedAttributeChoices(attributes);

    const hpKeywords = ['hp', 'hitpoints', 'health', 'hit_points', 'vida', 'punti_ferita'];
    let defaultValue = '';
    for (const choice of choices) {
      const lowerValue = choice.value.toLowerCase();
      if (hpKeywords.some(kw => lowerValue.includes(kw))) {
        defaultValue = choice.value;
        break;
      }
    }

    let optionsHtml = '<option value="">— None —</option>';
    let currentGroup = '';
    for (const choice of choices) {
      if (choice.group !== currentGroup) {
        if (currentGroup) optionsHtml += '</optgroup>';
        optionsHtml += `<optgroup label="${choice.group}">`;
        currentGroup = choice.group;
      }
      const selected = choice.value === defaultValue ? ' selected' : '';
      optionsHtml += `<option value="${choice.value}"${selected}>${choice.label}</option>`;
    }
    if (currentGroup) optionsHtml += '</optgroup>';

    const content = `
      <p>${game.i18n.localize('CRLNGN_UI.combat.configureResourceMessage')}</p>
      <div class="form-group">
        <label>${game.i18n.localize('CRLNGN_UI.combat.trackedResource')}</label>
        <select name="resource" style="width: 100%;">${optionsHtml}</select>
      </div>
    `;

    const result = await foundry.applications.api.DialogV2.wait({
      window: {
        title: game.i18n.localize('CRLNGN_UI.combat.configureResourceTitle'),
        icon: 'fas fa-heart'
      },
      position: {
        width: 400
      },
      content,
      buttons: [
        {
          action: 'save',
          label: game.i18n.localize('Save'),
          icon: 'fas fa-save',
          default: true,
          callback: (event, button, dialog) => {
            return button.form.elements.resource.value;
          }
        },
        {
          action: 'cancel',
          label: game.i18n.localize('Cancel'),
          icon: 'fas fa-times'
        }
      ],
      rejectClose: false
    });

    if (result && result !== 'cancel' && result !== '') {
      await SettingsUtil.set(SETTINGS.carouselTrackedResource.tag, result);
      ui.combat?.render();
    } else {
      await SettingsUtil.set(SETTINGS.carouselShowAllHP.tag, 'disabled');
    }
  }

  /**
   * Move the encounter context menu button into the window header
   */
  static addCombatToggleButton = (combatPopout, windowHeader) => {
    if (!windowHeader || !combatPopout) return;
    if (!game.user?.isGM) return;
    if (windowHeader.querySelector('.crlngn-combat-toggle-container')) return;

    const contextBtn = combatPopout.querySelector('.combat-tracker-header .encounter-context-menu');
    if (!contextBtn) return;

    const toggleContainer = document.createElement('div');
    toggleContainer.className = 'crlngn-combat-toggle-container';

    contextBtn.setAttribute('data-tooltip-direction', 'LEFT');
    toggleContainer.appendChild(contextBtn);

    windowHeader.appendChild(toggleContainer);
  }

  /**
   * Update the round counter badge state
   */
  static updateCombatToggleButton = (combatPopout) => {
    if (!combatPopout) {
      combatPopout = document.querySelector('#combat-popout');
    }
    if (!combatPopout) return;

    const combat = game.combat;
    const isStarted = combat?.started;
    const round = combat?.round || 0;

    const roundBadge = combatPopout.querySelector('.crlngn-round-counter');
    if (roundBadge) {
      roundBadge.textContent = round;
      roundBadge.style.display = isStarted && round > 0 ? '' : 'none';
    }
  }

  /**
   * Apply the carousel scale CSS variable
   */
  static applyScale = (combatPopout, scale) => {
    if (!combatPopout) return;

    let finalScale = scale ?? CombatCarousel.#scale ?? 1;

    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const isPortraitTablet = window.matchMedia('(max-width: 1024px) and (orientation: portrait)').matches;
    if (isMobile || isPortraitTablet) {
      finalScale = Math.min(finalScale, 0.7);
    }

    combatPopout.style.setProperty('--carousel-scale', finalScale);
    CombatCarousel.#scale = finalScale;
  }

  /**
   * Get the current scale from CSS variable or fallback to stored value
   */
  static #getCurrentScale = () => {
    const combatPopout = document.querySelector('#combat-popout');
    if (combatPopout) {
      const cssScale = getComputedStyle(combatPopout).getPropertyValue('--carousel-scale');
      if (cssScale) {
        return parseFloat(cssScale) || CombatCarousel.#scale;
      }
    }
    return CombatCarousel.#scale;
  }

  /**
   * Calculate STEP and TRACK constants based on card dimensions
   */
  static #calculateTrackConstants = () => {
    const result = CarouselTransforms.calculateTrackConstants(CombatCarousel.#state, {
      getCurrentScale: CombatCarousel.#getCurrentScale
    });
    CombatCarousel.#STEP = result.STEP;
    CombatCarousel.#TRACK = result.TRACK;
  }

  /**
   * Scroll to show the active combatant
   */
  static centerOnActive = (animate = true) => {
    CarouselInteraction.centerOnActive(animate, CombatCarousel.#state, CombatCarousel.#getConfig());
  }

  /**
   * Update resource bars for combatants in the carousel
   * @param {Set<string>} [actorIds] - Only update combatants of these actors (all combatants if omitted)
   */
  static updateResourceBars = (actorIds) => {
    const tracker = document.querySelector('#combat-popout .combat-tracker');
    if (!tracker) return;

    const combat = game.combat;
    if (!combat) return;

    const combatantElements = tracker.querySelectorAll(':scope > li.combatant:not(.crlngn-clone)');

    combatantElements.forEach(element => {
      const combatantId = element.dataset.combatantId;
      const combatant = combat.combatants.get(combatantId);
      if (!combatant) return;
      if (actorIds && !actorIds.has(combatant.actor?.id)) return;

      CombatCarousel.#updateResourceBarElement(element, combatant);
    });
  }

  /**
   * Get the resource data for a combatant based on combat tracker settings
   */
  static #getCombatantResource = (combatant) => {
    const SETTINGS = getSettings();
    if (!combatant?.actor) return null;

    const resourcePath = SettingsUtil.get(SETTINGS.carouselTrackedResource.tag);
    if (!resourcePath) return null;

    const actorSystem = combatant.actor.system;
    let value, max, isReversed = false;

    const resource = foundry.utils.getProperty(actorSystem, resourcePath);

    if (resource && typeof resource === 'object') {
      value = resource.value;
      max = resource.max;
      if (resource.isReversed === true) isReversed = true;
    } else {
      value = resource;
      max = foundry.utils.getProperty(actorSystem, resourcePath + ".max");

      if (max === undefined && resourcePath.endsWith(".value")) {
        const maxPath = resourcePath.replace(/\.value$/, ".max");
        max = foundry.utils.getProperty(actorSystem, maxPath);
      }

      if (max === undefined) {
        const pathParts = resourcePath.split('.');
        if (pathParts.length > 1) {
          pathParts.pop();
          const parentPath = pathParts.join('.');
          const parentResource = foundry.utils.getProperty(actorSystem, parentPath);
          if (parentResource && typeof parentResource === 'object') {
            max = parentResource.max;
          }
        }
      }

      const pathParts = resourcePath.split('.');
      if (pathParts.length > 1) {
        pathParts.pop();
        const parentPath = pathParts.join('.');
        const parentResource = foundry.utils.getProperty(actorSystem, parentPath);
        if (parentResource?.isReversed === true) isReversed = true;
      }
    }

    if (typeof value !== 'number' || typeof max !== 'number') return null;

    return { value, max, isReversed };
  }

  /**
   * Check if the current user can see a combatant's resource bar
   */
  static #canSeeResourceBar = (combatant) => {
    const SETTINGS = getSettings();
    const showAllHP = SettingsUtil.get(SETTINGS.carouselShowAllHP.tag);
    if (showAllHP === 'disabled') return false;
    if (showAllHP === 'all') return true;
    if (game.user?.isGM) return true;
    return combatant?.actor?.testUserPermission(game.user, 'OBSERVER') ?? false;
  }

  /**
   * Update the resource bar display for a combatant
   */
  static #updateResourceBarElement = (element, combatant, skipTransition = false) => {
    const resourceEl = element.querySelector(':scope > .token-resource');
    if (!resourceEl) return;

    if (!CombatCarousel.#canSeeResourceBar(combatant)) {
      resourceEl.style.display = 'none';
      return;
    }
    resourceEl.style.display = '';

    const resource = CombatCarousel.#getCombatantResource(combatant);
    if (!resource) return;

    let percentage;
    if (resource.isReversed) {
      percentage = resource.max > 0 ? Math.max(0, Math.min(100, ((resource.max - resource.value) / resource.max) * 100)) : 100;
    } else {
      percentage = resource.max > 0 ? Math.max(0, Math.min(100, (resource.value / resource.max) * 100)) : 0;
    }

    if (skipTransition) {
      resourceEl.classList.add('no-transition');
    }

    resourceEl.style.setProperty('--resource-pct', `${percentage}%`);
    resourceEl.classList.remove('critical', 'wounded');
    if (percentage <= 25) {
      resourceEl.classList.add('critical');
    } else if (percentage <= 50) {
      resourceEl.classList.add('wounded');
    }

    if (skipTransition) {
      resourceEl.offsetHeight;
      resourceEl.classList.remove('no-transition');
    }
  }

  /**
   * Add resource bars to all combatants after carousel init
   */
  static #addResourceBars = (tracker) => {
    const combat = game.combat;
    if (!combat) return;

    const combatantElements = tracker.querySelectorAll(':scope > li.combatant:not(.crlngn-clone)');

    combatantElements.forEach(element => {
      const combatantId = element.dataset.combatantId;
      const combatant = combat.combatants.get(combatantId);
      if (!combatant) return;

      CombatCarousel.#updateResourceBarElement(element, combatant, true);
    });
  }

  /**
   * Calculate how many cards can be visible in the container
   */
  static #calculateVisibleCount = (containerWidth, totalCombatants) => {
    const scale = CombatCarousel.#getCurrentScale();
    const baseFontSize = 16;
    const cardWidth = 5.5 * baseFontSize * scale;
    const gap = 0.5 * baseFontSize * scale;

    const allCardsWidth = (totalCombatants * cardWidth) + ((totalCombatants - 1) * gap);
    if (allCardsWidth <= containerWidth) {
      return totalCombatants;
    }

    let visibleCount = Math.floor((containerWidth + gap) / (cardWidth + gap));
    return Math.max(1, visibleCount);
  }

  /**
   * Recalculate state based on current combatants and container
   */
  static #recalculateState = (tracker) => {
    const state = CombatCarousel.#state;
    const combatants = Array.from(tracker.querySelectorAll(':scope > li.combatant:not(.crlngn-clone)'));

    state.allCombatantIds = combatants.map(c => c.dataset.combatantId);

    const combatPopout = tracker.closest('#combat-popout');
    const isDocked = combatPopout?.classList.contains('docked-top') || combatPopout?.classList.contains('docked-bottom');

    if (isDocked) {
      const screenWidth = window.innerWidth;
      const styles = getComputedStyle(document.body);
      const sidebarWidth = parseFloat(styles.getPropertyValue('--sidebar-width')) || 300;
      const controlItemSize = parseFloat(styles.getPropertyValue('--control-item-size')) || 44;

      const SETTINGS = getSettings();
      const takeFullWidth = SettingsUtil.get(SETTINGS.combatTrackerTakeFullWidth.tag) ?? false;
      const isSidebarExpanded = document.body.classList.contains('crlngn-sidebar-expanded');

      if (screenWidth < 540) {
        state.containerWidth = screenWidth;
      } else if (screenWidth < 1024) {
        state.containerWidth = screenWidth - (controlItemSize * 2);
      } else {
        if (takeFullWidth) {
          if (isSidebarExpanded) {
            state.containerWidth = screenWidth - (2 * sidebarWidth) - (controlItemSize * 4);
          } else {
            state.containerWidth = screenWidth - (controlItemSize * 4);
          }
        } else {
          state.containerWidth = screenWidth - (2 * sidebarWidth) - (controlItemSize * 4);
        }
      }
    } else {
      const windowContent = tracker.closest('.window-content');
      state.containerWidth = windowContent?.clientWidth || tracker.parentElement?.clientWidth || 800;
    }

    const totalCount = state.allCombatantIds.length;
    state.visibleCount = CombatCarousel.#calculateVisibleCount(state.containerWidth, totalCount);
  }

  /**
   * Build the carousel DOM with absolute positioning
   */
  static #buildDOM = (tracker) => {
    const state = CombatCarousel.#state;

    const allCombatantElements = Array.from(tracker.querySelectorAll(':scope > li.combatant:not(.crlngn-clone)'));
    const allCombatants = state.allCombatantIds
      .map(id => allCombatantElements.find(el => el.dataset.combatantId === id))
      .filter(Boolean);

    allCombatants.forEach((c) => {
      c.style.display = '';
      c.style.opacity = '';
      c.style.transition = '';
      c.setAttribute('draggable', 'false');
    });

    if (CarouselTransforms.shouldUseInfiniteWrap(state)) {
      tracker.classList.add('crlngn-infinite-carousel');
    } else {
      tracker.classList.remove('crlngn-infinite-carousel');
    }

    const scale = CombatCarousel.#getCurrentScale();
    const baseFontSize = 16;
    const cardWidth = 5.5 * baseFontSize * scale;
    const gap = 0.5 * baseFontSize * scale;
    const trackerWidth = (state.visibleCount * cardWidth) + ((state.visibleCount - 1) * gap);

    tracker.style.width = `${trackerWidth}px`;
    tracker.style.minWidth = `${trackerWidth}px`;
    CombatCarousel.#trackerWidth = trackerWidth;

    LogUtil.log("CombatCarousel - setting tracker width", [
      "visibleCount:", state.visibleCount,
      "cardWidth:", cardWidth,
      "trackerWidth:", trackerWidth
    ]);

    if (CarouselInteraction.shouldEnforceCentering(state)) {
      const combat = game.combat;
      const activeId = combat?.combatant?.id;
      if (activeId) {
        const activeIndex = state.allCombatantIds.indexOf(activeId);
        if (activeIndex !== -1) {
          state.scrollX = activeIndex * CombatCarousel.#STEP;
        }
      }
    } else {
      state.scrollX = 0;
    }

    CarouselTransforms.updateTransforms(state, CombatCarousel.#getConfig());
    CombatCarousel.#addResourceBars(tracker);

    requestAnimationFrame(() => {
      CarouselTransforms.updateTransforms(state, CombatCarousel.#getConfig());
    });

    CombatCarousel.#previousCombatantIds = [...state.allCombatantIds];

    LogUtil.log("CombatCarousel.buildDOM (infinite)", [
      "visibleCount:", state.visibleCount,
      "scrollX:", state.scrollX,
      "TRACK:", CombatCarousel.#TRACK,
      "STEP:", CombatCarousel.#STEP,
      "trackerWidth:", trackerWidth
    ]);
  }

  /**
   * Initialize ResizeObserver for carousel responsiveness
   */
  static #initResizeObserver = (combatPopout) => {
    if (CombatCarousel.#resizeObserver) {
      CombatCarousel.#resizeObserver.disconnect();
    }

    if (CombatCarousel.#boundWindowResize) {
      window.removeEventListener('resize', CombatCarousel.#boundWindowResize);
    }

    if (CombatCarousel.#sidebarHookId !== null) {
      Hooks.off('collapseSidebar', CombatCarousel.#sidebarHookId);
      CombatCarousel.#sidebarHookId = null;
    }

    if (CombatCarousel.#sidebarWidthHookId !== null) {
      Hooks.off(HOOKS_CRLNGN.SIDEBAR_WIDTH_CHANGED, CombatCarousel.#sidebarWidthHookId);
      CombatCarousel.#sidebarWidthHookId = null;
    }

    const windowContent = combatPopout.querySelector('.window-content');
    if (!windowContent) return;

    const debouncedResize = GeneralUtil.debounce(() => {
      const tracker = document.querySelector('#combat-popout .combat-tracker');
      if (tracker) {
        CombatCarousel.#recalculateState(tracker);
        CombatCarousel.#calculateTrackConstants();
        CombatCarousel.adjustTrackerWidth(tracker);

        if (!CarouselTransforms.shouldUseInfiniteWrap(CombatCarousel.#state)) {
          const maxScrollX = CarouselTransforms.getMaxScrollX(CombatCarousel.#state, CombatCarousel.#STEP);
          if (CombatCarousel.#state.scrollX > maxScrollX) {
            CombatCarousel.#state.scrollX = maxScrollX;
          }
        }

        CarouselTransforms.updateTransforms(CombatCarousel.#state, CombatCarousel.#getConfig());
      }
    }, 100);

    CombatCarousel.#resizeObserver = new ResizeObserver(debouncedResize);
    CombatCarousel.#resizeObserver.observe(windowContent);

    CombatCarousel.#boundWindowResize = debouncedResize;
    window.addEventListener('resize', CombatCarousel.#boundWindowResize);

    CombatCarousel.#sidebarHookId = Hooks.on('collapseSidebar', debouncedResize);
    CombatCarousel.#sidebarWidthHookId = Hooks.on(HOOKS_CRLNGN.SIDEBAR_WIDTH_CHANGED, debouncedResize);
  }

  /**
   * Clean up the carousel ResizeObserver and window resize listener
   */
  static #cleanupResizeObserver = () => {
    if (CombatCarousel.#resizeObserver) {
      CombatCarousel.#resizeObserver.disconnect();
      CombatCarousel.#resizeObserver = null;
    }

    if (CombatCarousel.#boundWindowResize) {
      window.removeEventListener('resize', CombatCarousel.#boundWindowResize);
      CombatCarousel.#boundWindowResize = null;
    }

    if (CombatCarousel.#sidebarHookId !== null) {
      Hooks.off('collapseSidebar', CombatCarousel.#sidebarHookId);
      CombatCarousel.#sidebarHookId = null;
    }

    if (CombatCarousel.#sidebarWidthHookId !== null) {
      Hooks.off(HOOKS_CRLNGN.SIDEBAR_WIDTH_CHANGED, CombatCarousel.#sidebarWidthHookId);
      CombatCarousel.#sidebarWidthHookId = null;
    }
  }
}
