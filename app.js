(() => {
        'use strict';

        // --------------------------------------------------------------------------
        // 1. Grading Scale: India (10-Point System)
        // --------------------------------------------------------------------------
        const GRADING_SCALE = {
            name: 'India',
            max: 10,
            grades: [
                { letter: 'O', points: 10.0, minMarks: 90 },
                { letter: 'A+', points: 9.0, minMarks: 80 },
                { letter: 'A', points: 8.0, minMarks: 70 },
                { letter: 'B+', points: 7.0, minMarks: 60 },
                { letter: 'B', points: 6.0, minMarks: 50 },
                { letter: 'C', points: 5.0, minMarks: 40 },
                { letter: 'P', points: 4.0, minMarks: 35 },
                { letter: 'F', points: 0.0, minMarks: 0 }
            ]
        };

        const STORAGE_KEY = 'gradify_clean_suite_v1';

        // --------------------------------------------------------------------------
        // 2. Default State
        // --------------------------------------------------------------------------
        const DEFAULT_STATE = {
            scale: 'scale10',
            theme: 'dark',
            // 1. SGPA Calculator Subjects
            sgpaSubjects: [
                { id: 's1', name: '', credits: 0, grade: 'F' }
            ],
            // 2. CGPA Calculator Semesters
            cgpaSemesters: [
                { id: 'sem1', name: '', sgpa: 0, credits: 0 }
            ],
            // 3. What If Simulator Baseline
            whatIf: {
                baseCgpa: 7.86,
                baseCredits: 40,
                simSgpa: 9,
                nextCredits: 20
            },
            // 4. Subject Grade Calculator Rows
            subjectGrades: [
                { id: 'sub1', name: '', gradingType: 'absolute', hasPractical: false, labMarks: 0, sessional1: 0, sessional2: 0, internal: 0 }
            ]
        };

        let state = JSON.parse(JSON.stringify(DEFAULT_STATE));

        // --------------------------------------------------------------------------
        // 3. Helpers
        // --------------------------------------------------------------------------
        const uid = () => 'id_' + Math.random().toString(36).substring(2, 11);

        const getActiveScale = () => GRADING_SCALE;

        const getGradePoints = (gradeLetter) => {
            const found = getActiveScale().grades.find(g => g.letter === gradeLetter);
            return found ? found.points : 0;
        };

        const getGradeFromMarks = (totalMarks) => {
            const scale = getActiveScale();
            for (const g of scale.grades) {
                if (totalMarks >= g.minMarks) {
                    return g;
                }
            }
            return scale.grades[scale.grades.length - 1];
        };

        const saveState = () => {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            } catch (e) {
                console.warn('Could not save to localStorage', e);
            }
        };

        const loadState = () => {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                if (saved) {
                    const parsed = JSON.parse(saved);
                    // Migrate old data: if rows missing sessional1 or gradingType, reset
                    if (parsed.subjectGrades && parsed.subjectGrades.length > 0) {
                        const firstRow = parsed.subjectGrades[0];
                        if (firstRow.sessional1 === undefined || firstRow.gradingType === undefined) {
                            parsed.subjectGrades = DEFAULT_STATE.subjectGrades;
                        } else {
                            // Ensure newer fields have defaults for older saved data
                            parsed.subjectGrades = parsed.subjectGrades.map(sub => ({
                                hasPractical: false,
                                labMarks: 75,
                                ...sub
                            }));
                        }
                    }
                    state = {
                        ...DEFAULT_STATE,
                        ...parsed,
                        whatIf: {...DEFAULT_STATE.whatIf, ...(parsed.whatIf || {}) }
                    };
                }
            } catch (e) {
                state = JSON.parse(JSON.stringify(DEFAULT_STATE));
            }
        };

        // --------------------------------------------------------------------------
        // 4. Module 1: SGPA Calculator
        // --------------------------------------------------------------------------
        const renderSgpaTable = () => {
                const tbody = document.getElementById('sgpa-tbody');
                if (!tbody) return;

                const scale = getActiveScale();

                tbody.innerHTML = state.sgpaSubjects.map(sub => {
                            const c = parseFloat(sub.credits) || 0;
                            const gp = getGradePoints(sub.grade);
                            const rowPoints = (c * gp).toFixed(1);

                            return `
        <tr data-id="${sub.id}">
          <td>
            <input type="text" class="clean-input sub-name" placeholder="Subject Name" value="${escapeHtml(sub.name)}" />
          </td>
          <td>
            <input type="number" step="0.5" min="0.5" max="20" class="clean-input sub-credits" value="${sub.credits}" />
          </td>
          <td>
            <select class="clean-select sub-grade" style="width: 100%;">
              ${scale.grades.map(g => `<option value="${g.letter}" ${g.letter === sub.grade ? 'selected' : ''}>${g.letter} (${g.points})</option>`).join('')}
            </select>
          </td>
          <td style="text-align: center; font-weight: 600; color: var(--text-muted);" class="sgpa-row-pts">
            ${rowPoints}
          </td>
          <td style="text-align: right;">
            <button class="row-delete-btn del-sgpa-row" title="Delete subject">&times;</button>
          </td>
        </tr>
      `;
    }).join('');

    updateSgpaCalculations();
  };

  const updateSgpaCalculations = () => {
    let totalCredits = 0;
    let totalPoints = 0;

    state.sgpaSubjects.forEach(sub => {
      const c = parseFloat(sub.credits) || 0;
      if (c > 0) {
        totalCredits += c;
        totalPoints += c * getGradePoints(sub.grade);
      }
    });

    const sgpa = totalCredits > 0 ? (totalPoints / totalCredits) : 0;

    const liveEl = document.getElementById('sgpa-live-val');
    const creditsEl = document.getElementById('sgpa-total-credits');
    const breakdownEl = document.getElementById('sgpa-formula-breakdown');

    if (liveEl) liveEl.textContent = sgpa.toFixed(2);
    if (creditsEl) creditsEl.textContent = totalCredits % 1 === 0 ? totalCredits : totalCredits.toFixed(1);
    if (breakdownEl) breakdownEl.textContent = `${totalPoints.toFixed(1)} pts ÷ ${totalCredits} credits = ${sgpa.toFixed(2)}`;

    saveState();
  };

  // --------------------------------------------------------------------------
  // 5. Module 2: CGPA Calculator & Progress Graph
  // --------------------------------------------------------------------------
  const renderCgpaTable = () => {
    const tbody = document.getElementById('cgpa-tbody');
    if (!tbody) return;

    tbody.innerHTML = state.cgpaSemesters.map(sem => {
      const c = parseFloat(sem.credits) || 0;
      const s = parseFloat(sem.sgpa) || 0;
      const rowPoints = (c * s).toFixed(1);

      return `
        <tr data-id="${sem.id}">
          <td>
            <input type="text" class="clean-input sem-name" value="${escapeHtml(sem.name)}" placeholder="e.g. Semester 1" />
          </td>
          <td>
            <input type="number" step="0.01" min="0" max="${getActiveScale().max}" class="clean-input sem-sgpa" value="${sem.sgpa}" placeholder="SGPA" />
          </td>
          <td>
            <input type="number" step="0.5" min="1" max="50" class="clean-input sem-credits" value="${sem.credits}" placeholder="Credits" />
          </td>
          <td style="text-align: center; font-weight: 600; color: var(--text-muted);" class="cgpa-row-pts">
            ${rowPoints}
          </td>
          <td style="text-align: right;">
            <button class="row-delete-btn del-cgpa-row" title="Delete semester">&times;</button>
          </td>
        </tr>
      `;
    }).join('');

    updateCgpaCalculations();
  };

  const updateCgpaCalculations = () => {
    let totalCredits = 0;
    let totalQualityPoints = 0;

    state.cgpaSemesters.forEach(sem => {
      const c = parseFloat(sem.credits) || 0;
      const s = parseFloat(sem.sgpa) || 0;
      if (c > 0) {
        totalCredits += c;
        totalQualityPoints += (c * s);
      }
    });

    const cgpa = totalCredits > 0 ? (totalQualityPoints / totalCredits) : 0;
    const percentage = cgpa * 9.5;

    const liveEl = document.getElementById('cgpa-live-val');
    const creditsEl = document.getElementById('cgpa-total-credits');
    const pctEl = document.getElementById('cgpa-percentage');
    const breakdownEl = document.getElementById('cgpa-formula-breakdown');

    if (liveEl) liveEl.textContent = cgpa.toFixed(2);
    if (creditsEl) creditsEl.textContent = totalCredits % 1 === 0 ? totalCredits : totalCredits.toFixed(1);
    if (pctEl) pctEl.textContent = `${percentage.toFixed(1)}%`;
    if (breakdownEl) breakdownEl.textContent = `${totalQualityPoints.toFixed(1)} pts ÷ ${totalCredits} credits = ${cgpa.toFixed(2)}`;

    // Sync baseline to What-If simulator if available
    if (totalCredits > 0 && cgpa > 0) {
      const baseCgpaInput = document.getElementById('sim-base-cgpa');
      const baseCreditsInput = document.getElementById('sim-base-credits');
      if (baseCgpaInput && document.activeElement !== baseCgpaInput) {
        baseCgpaInput.value = cgpa.toFixed(2);
        state.whatIf.baseCgpa = parseFloat(cgpa.toFixed(2));
      }
      if (baseCreditsInput && document.activeElement !== baseCreditsInput) {
        baseCreditsInput.value = totalCredits;
        state.whatIf.baseCredits = totalCredits;
      }
      updateWhatIfSimulator();
    }

    renderAcademicProgressGraph();
    saveState();
  };

  // --------------------------------------------------------------------------
  // 6. Module 5: Simple Academic Progress Graph (HTML5 Canvas)
  // --------------------------------------------------------------------------
  const renderAcademicProgressGraph = () => {
    const canvas = document.getElementById('progress-canvas');
    const emptyEl = document.getElementById('progress-empty');
    if (!canvas) return;

    const validSemesters = state.cgpaSemesters.filter(s => parseFloat(s.credits) > 0 && parseFloat(s.sgpa) >= 0);

    const peakEl = document.getElementById('graph-peak-val');
    const avgEl = document.getElementById('graph-avg-val');
    const trendEl = document.getElementById('graph-trend-val');

    if (validSemesters.length === 0) {
      if (emptyEl) emptyEl.style.display = 'block';
      if (peakEl) peakEl.textContent = '--';
      if (avgEl) avgEl.textContent = '--';
      if (trendEl) trendEl.textContent = '--';
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    // Update Stats Chips
    const sgpas = validSemesters.map(s => parseFloat(s.sgpa) || 0);
    const peak = Math.max(...sgpas);
    const avg = sgpas.reduce((a, b) => a + b, 0) / sgpas.length;

    if (peakEl) peakEl.textContent = peak.toFixed(2);
    if (avgEl) avgEl.textContent = avg.toFixed(2);

    if (trendEl) {
      if (validSemesters.length > 1) {
        const diff = sgpas[sgpas.length - 1] - sgpas[sgpas.length - 2];
        if (diff > 0.05) trendEl.innerHTML = `<span style="color:var(--accent-emerald)">+${diff.toFixed(2)} &uarr;</span>`;
        else if (diff < -0.05) trendEl.innerHTML = `<span style="color:var(--accent-rose)">${diff.toFixed(2)} &darr;</span>`;
        else trendEl.innerHTML = `<span style="color:var(--accent-cyan)">Stable &rarr;</span>`;
      } else {
        trendEl.textContent = 'Baseline';
      }
    }

    // High-DPI Canvas Setup
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 340;
    const height = 220;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const scaleMax = getActiveScale().max;
    const padding = { top: 25, right: 25, bottom: 35, left: 35 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    const isDark = state.theme === 'dark';

    // Background Grid
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    ctx.fillStyle = isDark ? '#64748b' : '#94a3b8';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'right';

    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const val = (scaleMax / steps) * i;
      const y = padding.top + chartH - (val / scaleMax) * chartH;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();
      ctx.fillText(val.toFixed(1), padding.left - 6, y + 3);
    }

    // Compute Point Positions
    const points = validSemesters.map((s, idx) => {
      const x = validSemesters.length === 1
        ? padding.left + chartW / 2
        : padding.left + (idx / (validSemesters.length - 1)) * chartW;
      const y = padding.top + chartH - ((parseFloat(s.sgpa) || 0) / scaleMax) * chartH;
      return { x, y, sgpa: parseFloat(s.sgpa) || 0, name: s.name, idx };
    });

    // Area Gradient Fill
    if (points.length > 1) {
      const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
      gradient.addColorStop(0, isDark ? 'rgba(99, 102, 241, 0.35)' : 'rgba(79, 70, 229, 0.2)');
      gradient.addColorStop(1, isDark ? 'rgba(99, 102, 241, 0.0)' : 'rgba(79, 70, 229, 0.0)');

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        const xc = (points[i].x + points[i - 1].x) / 2;
        const yc = (points[i].y + points[i - 1].y) / 2;
        ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc);
      }
      ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
      ctx.lineTo(points[points.length - 1].x, padding.top + chartH);
      ctx.lineTo(points[0].x, padding.top + chartH);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
    }

    // Line Path
    ctx.beginPath();
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (points.length === 1) {
      ctx.arc(points[0].x, points[0].y, 5, 0, Math.PI * 2);
    } else {
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        const xc = (points[i].x + points[i - 1].x) / 2;
        const yc = (points[i].y + points[i - 1].y) / 2;
        ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, xc, yc);
      }
      ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
      ctx.stroke();
    }

    // Points and Labels
    ctx.textAlign = 'center';
    points.forEach((pt) => {
      // Glow circle
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#6366f1';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isDark ? '#0b0f19' : '#ffffff';
      ctx.stroke();

      // Top SGPA value
      ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
      ctx.font = 'bold 10px Outfit, sans-serif';
      ctx.fillText(pt.sgpa.toFixed(2), pt.x, pt.y - 8);

      // Bottom semester label
      ctx.fillStyle = isDark ? '#64748b' : '#94a3b8';
      ctx.font = '10px Inter, sans-serif';
      ctx.fillText(`Sem ${pt.idx + 1}`, pt.x, padding.top + chartH + 16);
    });
  };

  // --------------------------------------------------------------------------
  // 7. Module 3: "What If?" Simulator (with Slider)
  // --------------------------------------------------------------------------
  const updateWhatIfSimulator = () => {
    const baseCgpaInput = document.getElementById('sim-base-cgpa');
    const baseCreditsInput = document.getElementById('sim-base-credits');
    const slider = document.getElementById('sim-sgpa-slider');
    const nextCreditsInput = document.getElementById('sim-next-credits');
    const sliderBadge = document.getElementById('slider-val-badge');

    if (!baseCgpaInput || !baseCreditsInput || !slider || !nextCreditsInput) return;

    const baseCgpa = parseFloat(baseCgpaInput.value) || 0;
    const baseCredits = parseFloat(baseCreditsInput.value) || 0;
    const simSgpa = parseFloat(slider.value) || 0;
    const nextCredits = parseFloat(nextCreditsInput.value) || 20;

    // Update Slider Badge
    if (sliderBadge) {
      sliderBadge.textContent = `${simSgpa.toFixed(2)} SGPA`;
    }

    // Update Preset Chip active highlight
    const presetChips = document.querySelectorAll('.chip-btn');
    presetChips.forEach(chip => {
      const val = parseFloat(chip.dataset.val);
      chip.classList.toggle('active', Math.abs(val - simSgpa) < 0.02);
    });

    // Calculations
    const currentPoints = baseCgpa * baseCredits;
    const nextPoints = simSgpa * nextCredits;
    const totalCredits = baseCredits + nextCredits;
    const projectedCgpa = totalCredits > 0 ? (currentPoints + nextPoints) / totalCredits : 0;
    const diff = projectedCgpa - baseCgpa;

    // Display Numbers
    const curDisp = document.getElementById('sim-disp-current');
    const projDisp = document.getElementById('sim-disp-projected');
    if (curDisp) curDisp.textContent = baseCgpa.toFixed(2);
    if (projDisp) projDisp.textContent = projectedCgpa.toFixed(2);

    // Impact Banner
    const impactBanner = document.getElementById('sim-impact-banner');
    const impactText = document.getElementById('sim-impact-text');
    if (impactBanner && impactText) {
      if (diff > 0.005) {
        impactBanner.style.background = 'rgba(16, 185, 129, 0.15)';
        impactBanner.style.borderColor = 'rgba(16, 185, 129, 0.3)';
        impactBanner.style.color = 'var(--accent-emerald)';
        impactText.textContent = `+${diff.toFixed(2)} Net Improvement`;
      } else if (diff < -0.005) {
        impactBanner.style.background = 'rgba(244, 63, 94, 0.15)';
        impactBanner.style.borderColor = 'rgba(244, 63, 94, 0.3)';
        impactBanner.style.color = 'var(--accent-rose)';
        impactText.textContent = `${diff.toFixed(2)} Impact`;
      } else {
        impactBanner.style.background = 'var(--bg-subtle)';
        impactBanner.style.borderColor = 'var(--border-color)';
        impactBanner.style.color = 'var(--text-muted)';
        impactText.textContent = '0.00 Neutral Impact';
      }
    }

    // Visual Comparison Bars
    const scaleMax = getActiveScale().max;
    const barCur = document.getElementById('bar-cur');
    const barProj = document.getElementById('bar-proj');
    if (barCur) barCur.style.width = `${Math.min(100, (baseCgpa / scaleMax) * 100)}%`;
    if (barProj) barProj.style.width = `${Math.min(100, (projectedCgpa / scaleMax) * 100)}%`;

    // Note Text
    const noteEl = document.getElementById('sim-note');
    if (noteEl) {
      if (diff > 0) {
        noteEl.textContent = `Scoring ${simSgpa.toFixed(2)} SGPA across ${nextCredits} credits will boost your cumulative CGPA from ${baseCgpa.toFixed(2)} to ${projectedCgpa.toFixed(2)}.`;
      } else if (diff < 0) {
        noteEl.textContent = `Scoring ${simSgpa.toFixed(2)} SGPA across ${nextCredits} credits will lower your cumulative CGPA from ${baseCgpa.toFixed(2)} to ${projectedCgpa.toFixed(2)}.`;
      } else {
        noteEl.textContent = `Scoring ${simSgpa.toFixed(2)} SGPA maintains your current CGPA at ${baseCgpa.toFixed(2)}.`;
      }
    }

    // Save simulator state
    state.whatIf = { baseCgpa, baseCredits, simSgpa, nextCredits };
    saveState();
  };

  // --------------------------------------------------------------------------
  // 8. Module 4: Subject-Wise Grade Calculator
  // Absolute: marks 0-100 → weighted total → lookup grade by mark range
  // Relative: grade letters → weighted grade points → lookup final grade
  // --------------------------------------------------------------------------

  /**
   * Returns { total, displayTotal, gradeObj, isRelative } for a subject row.
   *
   * Absolute: total = 0.30*s1 + 0.45*s2 + 0.25*int (marks out of 100)
   * Relative (theory only): theoryGP = 0.30*s1_gp + 0.45*s2_gp + 0.25*int_gp
   * Relative + Practical: finalGP = 0.70*theoryGP + 0.30*labGP  (lab is absolute marks → GP)
   */
  const calculateSubjectResult = (sub) => {
    const scale = getActiveScale();
    if (sub.gradingType === 'relative') {
      // Theory: weighted grade points from grade letters (30% S1 + 45% S2 + 25% Internal)
      const s1gp = getGradePoints(sub.sessional1);
      const s2gp = getGradePoints(sub.sessional2);
      const intgp = getGradePoints(sub.internal);
      const theoryGP = (0.30 * s1gp) + (0.45 * s2gp) + (0.25 * intgp);

      let finalGP, displayTotal;

      if (sub.hasPractical) {
        // Lab is always absolute: marks 0-100 → grade points via absolute lookup
        const labMarks = parseFloat(sub.labMarks) || 0;
        const labGP = getGradeFromMarks(labMarks).points;
        finalGP = (0.70 * theoryGP) + (0.30 * labGP);
        displayTotal = `${finalGP.toFixed(2)} GP (T+L)`;
      } else {
        finalGP = theoryGP;
        displayTotal = `${theoryGP.toFixed(2)} GP`;
      }

      // Map finalGP to nearest grade letter
      const sorted = [...scale.grades].sort((a, b) => a.points - b.points);
      let gradeObj = sorted[0];
      for (const g of sorted) {
        if (finalGP >= g.points - 0.001) gradeObj = g;
      }
      return { total: finalGP, displayTotal, gradeObj, isRelative: true };
    } else {
      // Absolute: marks-based weighted total
      const s1 = parseFloat(sub.sessional1) || 0;
      const s2 = parseFloat(sub.sessional2) || 0;
      const intern = parseFloat(sub.internal) || 0;
      const total = (0.30 * s1) + (0.45 * s2) + (0.25 * intern);
      const gradeObj = getGradeFromMarks(total);
      return { total, displayTotal: total.toFixed(1) + ' / 100', gradeObj, isRelative: false };
    }
  };

  const buildGradeSelect = (selectedLetter, cssClass) => {
    const scale = getActiveScale();
    return `<select class="clean-select ${cssClass}" style="width:100%;font-size:0.8rem;padding:6px 8px;">
      ${scale.grades.map(g => `<option value="${g.letter}" ${g.letter === selectedLetter ? 'selected' : ''}>${g.letter} (${g.points})</option>`).join('')}
    </select>`;
  };

  const renderSubjectGradeTable = () => {
    const tbody = document.getElementById('subject-calc-tbody');
    if (!tbody) return;

    tbody.innerHTML = state.subjectGrades.map(sub => {
      const { displayTotal, gradeObj } = calculateSubjectResult(sub);
      const isRelative = sub.gradingType === 'relative';

      // Input cells differ based on grading type
      const s1Cell = isRelative
        ? buildGradeSelect(sub.sessional1, 'sub-calc-s1-grade')
        : `<input type="number" step="0.5" min="0" max="100" class="clean-input sub-calc-s1" value="${sub.sessional1}" placeholder="Marks/100" />`;

      const s2Cell = isRelative
        ? buildGradeSelect(sub.sessional2, 'sub-calc-s2-grade')
        : `<input type="number" step="0.5" min="0" max="100" class="clean-input sub-calc-s2" value="${sub.sessional2}" placeholder="Marks/100" />`;

      const intCell = isRelative
        ? buildGradeSelect(sub.internal, 'sub-calc-int-grade')
        : `<input type="number" step="0.5" min="0" max="100" class="clean-input sub-calc-internal" value="${sub.internal}" placeholder="Marks/100" />`;

      return `
        <tr data-id="${sub.id}">
          <td>
            <div style="display:flex;flex-direction:column;gap:5px;">
              <input type="text" class="clean-input sub-calc-name" value="${escapeHtml(sub.name)}" placeholder="Subject Name" />
              <div class="grading-type-toggle">
                <button class="grade-type-btn ${!isRelative ? 'active-abs' : ''}" data-type="absolute">Absolute</button>
                <button class="grade-type-btn ${isRelative ? 'active-rel' : ''}" data-type="relative">Relative</button>
              </div>
              ${isRelative ? `
              <div class="grading-type-toggle">
                <button class="grade-type-btn ${!sub.hasPractical ? 'active-abs' : ''}" data-practical="false">Theory Only</button>
                <button class="grade-type-btn ${sub.hasPractical ? 'active-rel' : ''}" data-practical="true">+ Lab</button>
              </div>
              ${sub.hasPractical ? `
              <div class="lab-input-row">
                <span class="lab-input-label">Lab Marks (0-100)</span>
                <input type="number" min="0" max="100" step="0.5" class="clean-input sub-calc-lab" value="${sub.labMarks ?? 75}" placeholder="Lab/100" />
              </div>` : ''}
              ` : ''}
            </div>
          </td>
          <td>${s1Cell}</td>
          <td>${s2Cell}</td>
          <td>${intCell}</td>
          <td>
            <div class="grade-badge-cell">
              <span style="font-size:0.75rem;color:var(--text-muted);">${displayTotal}</span>
              <span class="grade-badge-chip ${isRelative ? 'chip-relative' : 'chip-absolute'}">${gradeObj.letter} (${gradeObj.points})</span>
            </div>
          </td>
          <td style="text-align: right;">
            <button class="row-delete-btn del-subject-row" title="Delete subject">&times;</button>
          </td>
        </tr>
      `;
    }).join('');

    updateSubjectGradeCalculations();
  };

  const updateSubjectGradeCalculations = () => {
    let totalGP = 0;
    let count = 0;

    state.subjectGrades.forEach(sub => {
      const { gradeObj } = calculateSubjectResult(sub);
      totalGP += gradeObj.points;
      count++;
    });

    const avg = count > 0 ? (totalGP / count) : 0;
    const avgEl = document.getElementById('subject-avg-score');
    // Show avg grade points and closest grade letter
    if (avgEl) {
      const scale = getActiveScale();
      const sorted = [...scale.grades].sort((a, b) => a.points - b.points);
      let avgGradeObj = sorted[0];
      for (const g of sorted) { if (avg >= g.points - 0.001) avgGradeObj = g; }
      avgEl.textContent = `${avg.toFixed(2)} GP ≈ ${avgGradeObj.letter}`;
    }

    saveState();
  };

  // --------------------------------------------------------------------------
  // 9. Event Listeners & Navigation
  // --------------------------------------------------------------------------
  const setupEvents = () => {
    // Filter Navigation (All Tools or Specific Module)
    const filterButtons = document.querySelectorAll('.tab-btn');
    const modules = document.querySelectorAll('.app-module');

    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        filterButtons.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });

        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        if (filter === 'all') {
          modules.forEach(m => m.classList.remove('hidden'));
        } else {
          modules.forEach(m => {
            if (m.id === filter) {
              m.classList.remove('hidden');
              m.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
              m.classList.add('hidden');
            }
          });
        }

        // Re-render graph so canvas fits dimensions
        setTimeout(renderAcademicProgressGraph, 60);
      });
    });


    // Theme Switcher
    const themeBtn = document.getElementById('theme-toggle-btn');
    themeBtn?.addEventListener('click', () => {
      const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
      state.theme = nextTheme;
      document.documentElement.setAttribute('data-theme', nextTheme);
      renderAcademicProgressGraph();
      saveState();
    });

    // Reset All Data
    document.getElementById('reset-all-btn')?.addEventListener('click', () => {
      if (confirm('Reset all modules to sample values?')) {
        state = JSON.parse(JSON.stringify(DEFAULT_STATE));
        document.documentElement.setAttribute('data-theme', state.theme);
        renderSgpaTable();
        renderCgpaTable();
        updateWhatIfSimulator();
        renderSubjectGradeTable();
      }
    });

    // --- SGPA Event Delegations ---
    document.getElementById('add-sgpa-row-btn')?.addEventListener('click', () => {
      state.sgpaSubjects.push({ id: uid(), name: '', credits: 3, grade: getActiveScale().grades[0].letter });
      renderSgpaTable();
    });

    const sgpaTbody = document.getElementById('sgpa-tbody');
    sgpaTbody?.addEventListener('input', (e) => {
      const row = e.target.closest('tr');
      const id = row?.dataset.id;
      const sub = state.sgpaSubjects.find(s => s.id === id);
      if (!sub) return;

      if (e.target.classList.contains('sub-name')) sub.name = e.target.value;
      if (e.target.classList.contains('sub-credits')) {
        sub.credits = parseFloat(e.target.value) || 0;
        const ptsEl = row.querySelector('.sgpa-row-pts');
        if (ptsEl) ptsEl.textContent = (sub.credits * getGradePoints(sub.grade)).toFixed(1);
        updateSgpaCalculations();
      }
    });

    sgpaTbody?.addEventListener('change', (e) => {
      const row = e.target.closest('tr');
      const id = row?.dataset.id;
      const sub = state.sgpaSubjects.find(s => s.id === id);
      if (!sub) return;

      if (e.target.classList.contains('sub-grade')) {
        sub.grade = e.target.value;
        const ptsEl = row.querySelector('.sgpa-row-pts');
        if (ptsEl) ptsEl.textContent = ((parseFloat(sub.credits) || 0) * getGradePoints(sub.grade)).toFixed(1);
        updateSgpaCalculations();
      }
    });

    sgpaTbody?.addEventListener('click', (e) => {
      if (e.target.classList.contains('del-sgpa-row')) {
        const row = e.target.closest('tr');
        const id = row?.dataset.id;
        state.sgpaSubjects = state.sgpaSubjects.filter(s => s.id !== id);
        renderSgpaTable();
      }
    });

    // --- CGPA Event Delegations ---
    document.getElementById('add-cgpa-sem-btn')?.addEventListener('click', () => {
      const nextNum = state.cgpaSemesters.length + 1;
      state.cgpaSemesters.push({ id: uid(), name: `Semester ${nextNum}`, sgpa: 8.0, credits: 20 });
      renderCgpaTable();
    });

    const cgpaTbody = document.getElementById('cgpa-tbody');
    cgpaTbody?.addEventListener('input', (e) => {
      const row = e.target.closest('tr');
      const id = row?.dataset.id;
      const sem = state.cgpaSemesters.find(s => s.id === id);
      if (!sem) return;

      if (e.target.classList.contains('sem-name')) sem.name = e.target.value;
      if (e.target.classList.contains('sem-sgpa') || e.target.classList.contains('sem-credits')) {
        if (e.target.classList.contains('sem-sgpa')) sem.sgpa = parseFloat(e.target.value) || 0;
        if (e.target.classList.contains('sem-credits')) sem.credits = parseFloat(e.target.value) || 0;
        const ptsEl = row.querySelector('.cgpa-row-pts');
        if (ptsEl) ptsEl.textContent = (sem.credits * sem.sgpa).toFixed(1);
        updateCgpaCalculations();
      }
    });

    cgpaTbody?.addEventListener('click', (e) => {
      if (e.target.classList.contains('del-cgpa-row')) {
        const row = e.target.closest('tr');
        const id = row?.dataset.id;
        state.cgpaSemesters = state.cgpaSemesters.filter(s => s.id !== id);
        renderCgpaTable();
      }
    });

    // --- What-If Simulator Events ---
    const simSlider = document.getElementById('sim-sgpa-slider');
    simSlider?.addEventListener('input', updateWhatIfSimulator);

    document.getElementById('sim-base-cgpa')?.addEventListener('input', updateWhatIfSimulator);
    document.getElementById('sim-base-credits')?.addEventListener('input', updateWhatIfSimulator);
    document.getElementById('sim-next-credits')?.addEventListener('input', updateWhatIfSimulator);

    // Preset chips
    document.getElementById('slider-presets')?.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip-btn');
      if (chip && simSlider) {
        simSlider.value = chip.dataset.val;
        updateWhatIfSimulator();
      }
    });

    // --- Subject Grade Calculator Events ---
    document.getElementById('add-subject-row-btn')?.addEventListener('click', () => {
      state.subjectGrades.push({
        id: uid(), name: '', gradingType: 'absolute',
        sessional1: 80, sessional2: 85, internal: 80
      });
      renderSubjectGradeTable();
    });

    const subjectTbody = document.getElementById('subject-calc-tbody');

    // Handle text/number inputs
    subjectTbody?.addEventListener('input', (e) => {
      const row = e.target.closest('tr');
      const id = row?.dataset.id;
      const sub = state.subjectGrades.find(s => s.id === id);
      if (!sub) return;

      if (e.target.classList.contains('sub-calc-name')) sub.name = e.target.value;
      if (e.target.classList.contains('sub-calc-s1')) sub.sessional1 = parseFloat(e.target.value) || 0;
      if (e.target.classList.contains('sub-calc-s2')) sub.sessional2 = parseFloat(e.target.value) || 0;
      if (e.target.classList.contains('sub-calc-internal')) sub.internal = parseFloat(e.target.value) || 0;
      if (e.target.classList.contains('sub-calc-lab')) sub.labMarks = parseFloat(e.target.value) || 0;

      const { displayTotal, gradeObj, isRelative } = calculateSubjectResult(sub);
      const badgeCell = row.querySelector('.grade-badge-cell');
      if (badgeCell) {
        badgeCell.innerHTML = `
          <span style="font-size:0.75rem;color:var(--text-muted);">${displayTotal}</span>
          <span class="grade-badge-chip ${isRelative ? 'chip-relative' : 'chip-absolute'}">${gradeObj.letter} (${gradeObj.points})</span>
        `;
      }
      updateSubjectGradeCalculations();
    });

    // Handle grade-letter selects (relative mode)
    subjectTbody?.addEventListener('change', (e) => {
      const row = e.target.closest('tr');
      const id = row?.dataset.id;
      const sub = state.subjectGrades.find(s => s.id === id);
      if (!sub) return;

      if (e.target.classList.contains('sub-calc-s1-grade')) sub.sessional1 = e.target.value;
      if (e.target.classList.contains('sub-calc-s2-grade')) sub.sessional2 = e.target.value;
      if (e.target.classList.contains('sub-calc-int-grade')) sub.internal = e.target.value;

      const { displayTotal, gradeObj, isRelative } = calculateSubjectResult(sub);
      const badgeCell = row.querySelector('.grade-badge-cell');
      if (badgeCell) {
        badgeCell.innerHTML = `
          <span style="font-size:0.75rem;color:var(--text-muted);">${displayTotal}</span>
          <span class="grade-badge-chip ${isRelative ? 'chip-relative' : 'chip-absolute'}">${gradeObj.letter} (${gradeObj.points})</span>
        `;
      }
      updateSubjectGradeCalculations();
    });

    // Handle grading type toggle buttons & row delete
    subjectTbody?.addEventListener('click', (e) => {
      const row = e.target.closest('tr');
      const id = row?.dataset.id;

      if (e.target.classList.contains('del-subject-row')) {
        state.subjectGrades = state.subjectGrades.filter(s => s.id !== id);
        renderSubjectGradeTable();
        return;
      }

      // Grading type toggle (Absolute / Relative)
      if (e.target.dataset.type) {
        const sub = state.subjectGrades.find(s => s.id === id);
        if (!sub) return;
        const newType = e.target.dataset.type;
        if (sub.gradingType === newType) return;
        sub.gradingType = newType;
        if (newType === 'relative') {
          sub.sessional1 = 'B+';
          sub.sessional2 = 'A';
          sub.internal = 'A+';
          sub.hasPractical = sub.hasPractical ?? false;
          sub.labMarks = sub.labMarks ?? 75;
        } else {
          sub.sessional1 = 75;
          sub.sessional2 = 80;
          sub.internal = 85;
        }
        renderSubjectGradeTable();
      }

      // Theory + Lab practical toggle
      if (e.target.dataset.practical !== undefined) {
        const sub = state.subjectGrades.find(s => s.id === id);
        if (!sub) return;
        const newPractical = e.target.dataset.practical === 'true';
        if (sub.hasPractical === newPractical) return;
        sub.hasPractical = newPractical;
        if (newPractical) sub.labMarks = sub.labMarks ?? 75;
        renderSubjectGradeTable();
      }
    });

    // Resize Graph on window resize
    window.addEventListener('resize', () => {
      clearTimeout(window._graphResizeTimer);
      window._graphResizeTimer = setTimeout(renderAcademicProgressGraph, 120);
    });
  };

  const escapeHtml = (str) => {
    return (str || '').replace(/[&<>"']/g, m => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[m]);
  };

  // --------------------------------------------------------------------------
  // 10. Init
  // --------------------------------------------------------------------------
  const init = () => {
    loadState();
    document.documentElement.setAttribute('data-theme', state.theme || 'dark');

    document.getElementById('sim-base-cgpa').value = state.whatIf.baseCgpa;
    document.getElementById('sim-base-credits').value = state.whatIf.baseCredits;
    document.getElementById('sim-sgpa-slider').value = state.whatIf.simSgpa;
    document.getElementById('sim-next-credits').value = state.whatIf.nextCredits;

    renderSgpaTable();
    renderCgpaTable();
    updateWhatIfSimulator();
    renderSubjectGradeTable();
    setupEvents();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();