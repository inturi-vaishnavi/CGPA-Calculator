# Gradify &bull; Simple & Modern Academic Suite

A clean, beautiful, and distraction-free academic suite featuring an **SGPA Calculator**, **CGPA Calculator**, interactive **"What If?" Simulator** with slider, **Subject-Wise Grade Calculator**, and a **Simple Academic Progress Graph**.

![Gradify Preview](https://img.shields.io/badge/License-MIT-blue.svg) ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/Vanilla_CSS3-1572B6?style=flat&logo=css3&logoColor=white) ![JavaScript](https://img.shields.io/badge/Vanilla_JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)


## 🌐 Live Demo

Experience Gradify here:

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-Visit_Website-brightgreen?style=for-the-badge)](https://inturi-vaishnavi.github.io/CGPA-Calculator/)

🔗 **Website:** https://inturi-vaishnavi.github.io/CGPA-Calculator/


##  The 5 Core Modules

1. **SGPA Calculator**:
   - Calculate single semester GPA by entering course names, credit hours, and letter grades.
   - Real-time updates with total credits and earned grade points.

2.  **CGPA Calculator**:
   - Calculate cumulative GPA across semesters using semester SGPAs and credit counts.
   - Displays cumulative CGPA, equivalent percentage, and total completed credits.

3.  **"What If?" Simulator (with Interactive Slider)**:
   - Experiment with hypothetical future grades without altering actual academic records.
   - **Interactive SGPA Slider**: Slide from 0.00 to 10.00 to see real-time impact on graduation CGPA.
   - Quick preset buttons (`10.0`, `9.0`, `8.5`, `8.0`, `7.5`).
   - Side-by-side comparison: Current CGPA vs. Projected CGPA, visual comparison progress bars, and net improvement banner (e.g. `Current: 7.86 -> Projected: 8.09 (+0.23)`).

4.  **Subject-Wise Grade Calculator**:
   - Compute final subject grades and grade points weighted by:
     - **30%** from **Sessional 1**
     - **45%** from **Sessional 2**
     - **25%** from **Internal**
   - Instant conversion to standard India 10-point letter grades and grade points.

5.  **Simple Academic Progress Graph**:
   - Minimalist, aesthetic, high-DPI Canvas graph tracking semester-by-semester SGPA performance.
   - Live summary chips showing Peak SGPA, Average SGPA, and Trajectory trend.

---

## 🇮🇳 Grading Scale: India (10 Scale)

Gradify strictly uses the standard **India 10-point scale**:

| Grade Letter | Grade Point | Marks Range |
|:---:|:---:|:---:|
| **O** | 10.0 | 90 &ndash; 100 |
| **A+** | 9.0 | 80 &ndash; 89 |
| **A** | 8.0 | 70 &ndash; 79 |
| **B+** | 7.0 | 60 &ndash; 69 |
| **B** | 6.0 | 50 &ndash; 59 |
| **C** | 5.0 | 40 &ndash; 49 |
| **P** | 4.0 | 35 &ndash; 39 |
| **F** | 0.0 | Below 35 |

---

##  Quick Start

Since Gradify is built using 100% vanilla web technologies (HTML5, CSS, modern JavaScript), no build tools or installations are needed.

### Running Locally
Start a local web server from the project folder:
```powershell
python -m http.server 8000
```

Keep that terminal open, then open [http://localhost:8000](http://localhost:8000) in your browser. On Windows, you can open it with:
```powershell
Start-Process "http://localhost:8000"
```

Alternatively, open `index.html` directly in a browser. This does not start a server, so the localhost link above will not work in that mode.

--

##  License
This project is open-source under the [MIT License](LICENSE).
