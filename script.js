document.addEventListener('DOMContentLoaded', () => {

    // --- DATA & CONFIG ---
    const heroesByRole = {
        'Roaming': ['Saber', 'Tigreal', 'Akai', 'Franco', 'Rafaela', 'Minataur', 'Natalia', 'Chou', 'Johnson', 'Estes', 'Gatotkaca', 'Grock', 'Hylos', 'Jawhead', 'Angela', 'Kaja', 'Selena', 'Belerick', 'Minsitthar', 'Khufra', 'Carmilla', 'Atlas', 'Khaleed', 'Mathilda', 'Gloo', 'Edith', 'Floryn', 'Chip', 'Kalea', 'Lolita', 'Hilda', 'Diggie'],
        'Gold Lane': ['Miya', 'Bruno', 'Clint', 'Layla', 'Moscov', 'Karrie', 'Irithel', 'Lesley', 'Hanabi', 'Claude', 'Kimmy', 'Harith', 'Granger', 'Wanwan', 'Popol and Kupa', 'Brody', 'Beatrix', 'Natan', 'Melissa', 'Ixia'],
        'Exp Lane': ['Balmond', 'Alice', 'Bane', 'Zilong', 'Freya', 'Chou', 'Sun', 'Alpha', 'Ruby', 'Lapu Lapu', 'Gatotkaca', 'Argus', 'Jawhead', 'Uranus', 'Aldous', 'Thamuz', 'Minsitthar', 'Badang', 'Guinevere', 'Esmeralda', 'Terizla', 'X.Borg', 'Dyrroth', 'Masha', 'Silvanna', 'Yu Zhong', 'Benedetta', 'Khaleed', 'Paquito', 'Gloo', 'Phoveus', 'Edith', 'Yin', 'Arlott', 'Cici', 'Lukas', 'Hilda'],
        'Mid Lane': ['Nana', 'Eudora', 'Gord', 'Kagura', 'Cyclops', 'Aurora', 'Odette', 'Zhask', 'Pharsa', 'Valir', 'Chang’e', 'Selena', 'Vale', 'Lunox', 'Kimmy', 'Harith', 'Kadita', 'Faramis', 'Lylia', 'Cecilion', 'Luo Yi', 'Valentina', 'Xavier', 'Novaria', 'Zhuxin', 'Zetian', 'Vexana', 'Yve'],
        'Jungling': ['Balmond', 'Saber', 'Alice', 'Alucard', 'Karina', 'Bane', 'Fanny', 'Hayabusa', 'Freya', 'Natalia', 'Sun', 'Alpha', 'Yi-Sun Shin', 'Roger', 'Harley', 'Lancelot', 'Helcurt', 'Gusion', 'Martis', 'Leomord', 'Hanzo', 'Ling', 'Dyrroth', 'Baxia', 'Popol and Kupa', 'Barats', 'Aulus', 'Aamon', 'Yin', 'Julian', 'Fredrinn', 'Joy', 'Nolan', 'Suyou', 'Lukas']
    };
    const junglers = [...new Set(heroesByRole['Jungling'])];
    const allHeroes = [...new Set(Object.values(heroesByRole).flat())].sort();
    const UNPICKED_HERO = 'Unpicked';
    const TIERS = ['S', 'A', 'B', 'C', 'D'];
    
    // Scoring: Higher is better. D-tier matchup is good for us, S-tier is bad.
    const tierScores = { S: -2, A: -1, B: 0, C: 1, D: 2, unranked: 0 }; 

    // --- STATE MANAGEMENT ---
    let state = {
        enemyPicks: [null, null, null, null, null],
        ourPicks: [null, null, null, null],
        matchupData: {},
        activeTier: null,
        draggedElement: null,
        // For comment modal
        currentCommenting: { jungler: null, hero: null }
    };

    // --- DOM ELEMENT CACHE ---
    const dom = {
        heroPool: document.getElementById('hero-pool'),
        enemySlots: document.querySelectorAll('#enemy-picks .slot'),
        ourSlots: document.querySelectorAll('#our-picks .slot'),
        priorityPickArea: document.getElementById('priority-pick-area'),
        junglerSelect: document.getElementById('jungler-select'),
        rankedTiersContainer: document.getElementById('ranked-tiers-container'),
        unrankedList: document.getElementById('tier-unranked'),
        tierTitles: document.querySelectorAll('.tier-title'),
        roleFilters: document.getElementById('role-filters'),
        heroPoolSearch: document.getElementById('hero-pool-search'),
        unrankedSearch: document.getElementById('unranked-search'),
        commentModal: {
            overlay: document.getElementById('comment-modal'),
            title: document.getElementById('modal-title'),
            textarea: document.getElementById('comment-textarea'),
            saveBtn: document.getElementById('save-comment-btn'),
            cancelBtn: document.getElementById('cancel-comment-btn')
        },
        resetBtn: document.getElementById('reset-button'),
        exportBtn: document.getElementById('export-data-btn'),
        importInput: document.getElementById('import-file-input')
    };

    // --- INITIALIZATION ---
    function init() {
        loadState();
        populateHeroPool();
        populateJunglerSelector();
        populateRoleFilters();
        renderAll();
        addEventListeners();
    }

    // --- LOCAL STORAGE & DATA ---
    function saveState() {
        localStorage.setItem('draftHelperState', JSON.stringify({
            enemyPicks: state.enemyPicks,
            ourPicks: state.ourPicks
        }));
        localStorage.setItem('draftHelperMatchups', JSON.stringify(state.matchupData));
    }

    function loadState() {
        const savedDraft = JSON.parse(localStorage.getItem('draftHelperState'));
        const savedMatchups = JSON.parse(localStorage.getItem('draftHelperMatchups'));

        if (savedDraft) {
            state.enemyPicks = savedDraft.enemyPicks || [null, null, null, null, null];
            state.ourPicks = savedDraft.ourPicks || [null, null, null, null];
        }
        if (savedMatchups) {
            state.matchupData = savedMatchups;
        }
        // Ensure all junglers have a matchup entry
        junglers.forEach(j => {
            if (!state.matchupData[j]) {
                state.matchupData[j] = { S: [], A: [], B: [], C: [], D: [] };
            }
        });
    }

    // --- RENDER & UI ---
    function renderAll() {
        renderDraftSlots(state.enemyPicks, dom.enemySlots);
        renderDraftSlots(state.ourPicks, dom.ourSlots);
        renderMatchupEditor(dom.junglerSelect.value);
        calculateAndRenderPriorityPick();
    }
    
    function createHeroElement(heroName, isUnpicked = false) {
        const el = document.createElement('div');
        el.className = isUnpicked ? 'unpicked-item' : 'hero-item';
        el.textContent = heroName;
        el.dataset.heroName = heroName;
        el.draggable = true;
        return el;
    }

    function populateHeroPool() {
        dom.heroPool.innerHTML = '';
        dom.heroPool.appendChild(createHeroElement(UNPICKED_HERO, true));
        Object.entries(heroesByRole).forEach(([role, heroes]) => {
            const roleHeader = document.createElement('div');
            roleHeader.className = 'role-header';
            roleHeader.textContent = role;
            dom.heroPool.appendChild(roleHeader);
            const uniqueHeroes = [...new Set(heroes)]; // Avoid duplicates in pool
            uniqueHeroes.forEach(hero => {
                if (allHeroes.includes(hero)) { // Ensure it's a valid hero
                    const el = createHeroElement(hero);
                    el.dataset.role = role;
                    dom.heroPool.appendChild(el);
                }
            });
        });
    }

    function renderDraftSlots(picks, slots) {
        slots.forEach((slot, i) => {
            slot.innerHTML = '';
            if (picks[i]) {
                const isUnpicked = picks[i] === UNPICKED_HERO;
                const heroEl = createHeroElement(picks[i], isUnpicked);
                slot.appendChild(heroEl);
            }
        });
    }

    // --- EVENT LISTENERS ---
    function addEventListeners() {
        document.addEventListener('dragstart', handleDragStart);
        document.addEventListener('dragover', handleDragOver);
        document.addEventListener('dragleave', handleDragLeave);
        document.addEventListener('drop', handleDrop);
        
        dom.resetBtn.addEventListener('click', resetDraft);
        dom.junglerSelect.addEventListener('change', () => renderMatchupEditor(dom.junglerSelect.value));
        dom.tierTitles.forEach(t => t.addEventListener('click', handleTierTitleClick));
        
        // Unified click listener for matchup items (both ranked and unranked)
        dom.rankedTiersContainer.addEventListener('click', handleMatchupItemClick);
        dom.unrankedList.addEventListener('click', handleMatchupItemClick);

        dom.roleFilters.addEventListener('click', handleRoleFilterClick);
        dom.heroPoolSearch.addEventListener('input', (e) => filterList(dom.heroPool, '.hero-item', e.target.value));
        dom.unrankedSearch.addEventListener('input', (e) => renderMatchupEditor(dom.junglerSelect.value));
        
        dom.commentModal.saveBtn.addEventListener('click', saveComment);
        dom.commentModal.cancelBtn.addEventListener('click', closeCommentModal);
        dom.commentModal.overlay.addEventListener('click', (e) => e.target === dom.commentModal.overlay && closeCommentModal());
        dom.exportBtn.addEventListener('click', exportData);
        dom.importInput.addEventListener('change', importData);
    }
    
    // --- CORE LOGIC: PRIORITY PICK (IMPROVED) ---
    function calculateAndRenderPriorityPick() {
        const enemyTeam = state.enemyPicks.filter(p => p && p !== UNPICKED_HERO);
        const allPicks = [...state.enemyPicks, ...state.ourPicks].filter(p => p);

        const availableJunglers = junglers.filter(j => !allPicks.includes(j));
        
        const scores = availableJunglers.map(jungler => {
            let score = 0;
            // 1. Matchup Score vs Enemies (Primary Logic)
            enemyTeam.forEach(enemy => {
                score += getMatchupScore(jungler, enemy);
            });
            return { name: jungler, score: score };
        });

        scores.sort((a, b) => b.score - a.score);
        
        dom.priorityPickArea.innerHTML = '';
        scores.slice(0, 3).forEach((pick, i) => {
            if (!pick.name) return;
            const pickEl = document.createElement('div');
            pickEl.className = `priority-pick top-${i + 1}`;
            pickEl.innerHTML = `
                <span class="pick-name">${i + 1}. ${pick.name}</span>
                <span class="pick-score">Counter Score: ${pick.score.toFixed(1)}</span>
            `;
            dom.priorityPickArea.appendChild(pickEl);
        });
    }

    function getMatchupScore(jungler, enemy) {
        const data = state.matchupData[jungler];
        if (!data || !enemy) return tierScores.unranked;
        for (const tier in data) {
            if (data[tier].some(h => h.name === enemy)) {
                return tierScores[tier] || tierScores.unranked;
            }
        }
        return tierScores.unranked;
    }

    // --- DRAG & DROP HANDLERS ---
    function handleDragStart(e) {
        state.draggedElement = e.target;
        e.dataTransfer.setData('text/plain', e.target.dataset.heroName);
        setTimeout(() => e.target.classList.add('dragging'), 0);
    }
    
    function handleDragOver(e) {
        e.preventDefault();
        const targetSlot = e.target.closest('.slot, .tier-drop-zone');
        if (targetSlot) {
            targetSlot.classList.add('drag-over');
        }
    }

    function handleDragLeave(e) {
        const targetSlot = e.target.closest('.slot, .tier-drop-zone');
        if (targetSlot) {
            targetSlot.classList.remove('drag-over');
        }
    }

    function handleDrop(e) {
        e.preventDefault();
        if (!state.draggedElement) return;
        state.draggedElement.classList.remove('dragging');
        document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
        
        const heroName = state.draggedElement.dataset.heroName;
        const targetSlot = e.target.closest('.slot');
        const targetTierZone = e.target.closest('.tier-drop-zone');

        if (targetSlot) { // Dropping into Draft Area
            handleDraftDrop(heroName, targetSlot);
        } else if (targetTierZone) { // Dropping into Matchup Editor
            handleTierDrop(heroName, targetTierZone);
        }
        
        state.draggedElement = null;
    }
    
    function handleDraftDrop(heroName, targetSlot) {
        const parentContainer = targetSlot.parentElement.id;
        const slotIndex = parseInt(targetSlot.dataset.slotIndex);
        const picksArray = parentContainer === 'enemy-picks' ? state.enemyPicks : state.ourPicks;
        
        const sourceSlot = state.draggedElement.parentElement;
        if (sourceSlot.classList.contains('slot')) { // Swapping between slots
            const sourceParent = sourceSlot.parentElement.id;
            const sourceIndex = parseInt(sourceSlot.dataset.slotIndex);
            const sourcePicksArray = sourceParent === 'enemy-picks' ? state.enemyPicks : state.ourPicks;
            
            [picksArray[slotIndex], sourcePicksArray[sourceIndex]] = [sourcePicksArray[sourceIndex], picksArray[slotIndex]];
        } else { // Dragging from pool
            picksArray[slotIndex] = heroName;
        }
        
        renderAll();
        saveState();
    }

    function handleTierDrop(heroName, targetZone) {
        const jungler = dom.junglerSelect.value;
        const targetTier = targetZone.dataset.tier;
        moveHeroToTier(jungler, heroName, targetTier);
    }


    // --- MATCHUP EDITOR & EVENT HANDLERS (FIXED & IMPLEMENTED) ---
    
    function moveHeroToTier(jungler, heroName, targetTier) {
        if (!jungler || !heroName) return;
        const data = state.matchupData[jungler];

        // 1. Remove from any existing tier
        let existingComment = null;
        TIERS.forEach(tier => {
            const index = data[tier].findIndex(h => h.name === heroName);
            if (index > -1) {
                existingComment = data[tier][index].comment;
                data[tier].splice(index, 1);
            }
        });

        // 2. Add to the new tier (if targetTier is not null)
        if (targetTier) {
             data[targetTier].push({ name: heroName, comment: existingComment });
        }
        
        renderMatchupEditor(jungler);
        saveState();
    }

    function createMatchupItemElement(heroName, comment) {
        const el = document.createElement('div');
        el.className = 'matchup-item';
        if (comment) el.classList.add('has-comment');
        el.dataset.heroName = heroName;
        el.draggable = true;

        const nameSpan = document.createElement('span');
        nameSpan.textContent = heroName;
        el.appendChild(nameSpan);

        const commentBtn = document.createElement('button');
        commentBtn.className = 'comment-btn';
        commentBtn.innerHTML = '📝';
        commentBtn.title = 'Add/Edit Comment';
        commentBtn.dataset.heroName = heroName;
        el.appendChild(commentBtn);

        return el;
    }

    function renderMatchupEditor(junglerName) {
        if (!junglerName) return;
        const matchups = state.matchupData[junglerName] || { S: [], A: [], B: [], C: [], D: [] };
        dom.unrankedList.innerHTML = '';
        dom.rankedTiersContainer.innerHTML = '';

        const allRankedHeroes = new Set();
        Object.values(matchups).flat().forEach(heroData => allRankedHeroes.add(heroData.name));
        
        TIERS.forEach(tier => {
            const section = document.createElement('div');
            section.className = 'tier-list-section';
            section.innerHTML = `
                <div class="tier-label" data-tier="${tier}">${tier}</div>
                <div class="tier-drop-zone" data-tier="${tier}"></div>
            `;
            const dropZone = section.querySelector('.tier-drop-zone');
            const heroesInTier = matchups[tier] || [];
            heroesInTier.forEach(heroData => {
                const el = createMatchupItemElement(heroData.name, heroData.comment);
                dropZone.appendChild(el);
            });
            dom.rankedTiersContainer.appendChild(section);
        });

        const unrankedHeroes = allHeroes.filter(hero => !allRankedHeroes.has(hero) && hero !== junglerName);
        const activeRoleFilters = new Set([...dom.roleFilters.querySelectorAll('.role-filter-btn.active')].map(btn => btn.dataset.role));
        const searchQuery = dom.unrankedSearch.value.toLowerCase();

        unrankedHeroes.forEach(heroName => {
            const heroRole = Object.keys(heroesByRole).find(role => heroesByRole[role].includes(heroName));
            if (activeRoleFilters.size > 0 && !activeRoleFilters.has(heroRole)) return;
            if (searchQuery && !heroName.toLowerCase().includes(searchQuery)) return;

            const el = createMatchupItemElement(heroName);
            dom.unrankedList.appendChild(el);
        });
    }

    function populateJunglerSelector() { 
        junglers.sort().forEach(j => dom.junglerSelect.add(new Option(j,j))); 
    }
    
    function populateRoleFilters() {
        dom.roleFilters.innerHTML = ''; // Clear existing
        const roles = Object.keys(heroesByRole);
        roles.forEach(role => {
            const btn = document.createElement('button');
            btn.className = 'role-filter-btn';
            btn.textContent = role;
            btn.dataset.role = role;
            dom.roleFilters.appendChild(btn);
        });
    }
    
    function handleTierTitleClick(e) {
        const tier = e.target.dataset.tier;
        if (state.activeTier === tier) {
            state.activeTier = null;
            e.target.classList.remove('active');
        } else {
            state.activeTier = tier;
            dom.tierTitles.forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
        }
    }
    
    function handleMatchupItemClick(e) {
        const item = e.target.closest('.matchup-item');
        if (!item) return;

        const heroName = item.dataset.heroName;
        const jungler = dom.junglerSelect.value;

        // If comment button was clicked
        if (e.target.classList.contains('comment-btn')) {
            openCommentModal(jungler, heroName);
            return;
        }

        const isRanked = item.closest('.tier-drop-zone');
        if (isRanked) {
            // Clicked a ranked hero -> move to unranked
            moveHeroToTier(jungler, heroName, null);
        } else if (state.activeTier) {
            // Clicked an unranked hero with an active tier -> rank it
            moveHeroToTier(jungler, heroName, state.activeTier);
        }
    }

    function handleRoleFilterClick(e) {
        const btn = e.target.closest('.role-filter-btn');
        if (!btn) return;
        btn.classList.toggle('active');
        renderMatchupEditor(dom.junglerSelect.value);
    }
    
    function filterList(container, itemSelector, query) {
        const lowerQuery = query.toLowerCase();
        container.querySelectorAll(itemSelector).forEach(item => {
            const heroName = item.dataset.heroName || '';
            const isVisible = heroName.toLowerCase().includes(lowerQuery);
            item.style.display = isVisible ? '' : 'none';
        });
    }

    function resetDraft() {
        state.enemyPicks.fill(null);
        state.ourPicks.fill(null);
        renderAll();
        saveState();
    }
    
    // --- MODAL & DATA I/O FUNCTIONS ---
    function openCommentModal(jungler, hero) {
        state.currentCommenting = { jungler, hero };
        dom.commentModal.title.textContent = `Notes for ${jungler} vs ${hero}`;
        const data = state.matchupData[jungler];
        let comment = '';
        for (const tier of TIERS) {
            const match = data[tier].find(h => h.name === hero);
            if (match) {
                comment = match.comment || '';
                break;
            }
        }
        dom.commentModal.textarea.value = comment;
        dom.commentModal.overlay.style.display = 'flex';
    }

    function closeCommentModal() {
        dom.commentModal.overlay.style.display = 'none';
    }

    function saveComment() {
        const { jungler, hero } = state.currentCommenting;
        const comment = dom.commentModal.textarea.value;
        const data = state.matchupData[jungler];
        for (const tier of TIERS) {
            const match = data[tier].find(h => h.name === hero);
            if (match) {
                match.comment = comment;
                break;
            }
        }
        closeCommentModal();
        renderMatchupEditor(jungler);
        saveState();
    }

    function exportData() {
        const dataStr = JSON.stringify(state.matchupData, null, 2);
        const blob = new Blob([dataStr], {type: "application/json"});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'draft-helper-matchups.json';
        a.click();
        URL.revokeObjectURL(url);
    }

    function importData(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const importedData = JSON.parse(event.target.result);
                // Basic validation
                if (typeof importedData === 'object' && importedData !== null) {
                    state.matchupData = importedData;
                    saveState();
                    renderAll();
                    alert('Data imported successfully!');
                } else {
                    alert('Invalid file format.');
                }
            } catch (error) {
                alert('Error parsing file: ' + error.message);
            }
        };
        reader.readAsText(file);
        // Reset input value to allow importing the same file again
        e.target.value = '';
    }

    // --- LAUNCH ---
    init();

});