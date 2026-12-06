/* 1204307 · AI study site */
(function () {
  "use strict";

  var STORE_KEY = "ai1204307.progress.v1";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function readProgress() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (error) {
      return {};
    }
  }

  function writeProgress(progress) {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(progress));
    } catch (error) {
      /* localStorage may be unavailable on some file:// setups */
    }
  }

  function countDone(progress, prefix) {
    return Object.keys(progress).filter(function (key) {
      return key.indexOf(prefix + "-") === 0 && progress[key];
    }).length;
  }

  /* ---------- mobile navigation ---------- */

  function initNav() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    function close() {
      toggle.setAttribute("aria-expanded", "false");
      nav.setAttribute("data-open", "false");
    }

    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.setAttribute("data-open", String(!open));
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", close);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") close();
    });

    document.addEventListener("click", function (event) {
      if (!nav.contains(event.target) && !toggle.contains(event.target)) close();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 780) close();
    });
  }

  /* ---------- reading progress ---------- */

  function initReadingProgress() {
    var bar = document.querySelector(".reading-progress span");
    if (!bar) return;

    var ticking = false;

    function update() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? window.scrollY / max : 0;
      bar.style.width = Math.min(100, Math.max(0, ratio * 100)) + "%";
      ticking = false;
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });

    window.addEventListener("resize", update);
    update();
  }

  /* ---------- table of contents ---------- */

  function initToc() {
    var toc = document.querySelector(".toc");
    if (!toc) return;

    var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
    var targets = links.map(function (link) {
      return document.querySelector(link.getAttribute("href"));
    }).filter(Boolean);
    if (!targets.length) return;

    var ticking = false;

    function update() {
      var header = document.querySelector(".site-header");
      var offset = (header ? header.offsetHeight : 72) + 48;
      var active = targets[0];

      targets.forEach(function (target) {
        if (target.getBoundingClientRect().top <= offset) active = target;
      });

      links.forEach(function (link) {
        var isActive = link.getAttribute("href") === "#" + active.id;
        link.classList.toggle("is-active", isActive);
        if (isActive) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });

      ticking = false;
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });

    window.addEventListener("resize", update);
    update();
  }

  /* ---------- hero concept map ---------- */

  function initHeroMap() {
    var map = document.querySelector(".hero-map");
    if (!map) return;

    var edges = Array.prototype.slice.call(map.querySelectorAll(".map-edge"));

    map.querySelectorAll(".map-node").forEach(function (node) {
      var key = node.getAttribute("data-key");
      var related = edges.filter(function (edge) {
        return edge.getAttribute("data-from") === key || edge.getAttribute("data-to") === key;
      });

      function light() {
        related.forEach(function (edge) { edge.classList.add("is-lit"); });
      }

      function unlight() {
        related.forEach(function (edge) { edge.classList.remove("is-lit"); });
      }

      node.addEventListener("mouseenter", light);
      node.addEventListener("mouseleave", unlight);
      node.addEventListener("focus", light);
      node.addEventListener("blur", unlight);
    });
  }

  /* ---------- tabs ---------- */

  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (root) {
      var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
      var panels = Array.prototype.slice.call(root.querySelectorAll('[role="tabpanel"]'));
      if (!tabs.length) return;

      function activate(index, moveFocus) {
        tabs.forEach(function (tab, i) {
          var selected = i === index;
          tab.setAttribute("aria-selected", String(selected));
          tab.tabIndex = selected ? 0 : -1;
          if (moveFocus && selected) tab.focus();
        });

        panels.forEach(function (panel, i) {
          var active = i === index;
          panel.classList.toggle("is-active", active);
          panel.hidden = !active;
        });
      }

      tabs.forEach(function (tab, index) {
        tab.addEventListener("click", function () { activate(index, false); });
        tab.addEventListener("keydown", function (event) {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            var direction = event.key === "ArrowRight" ? 1 : -1;
            activate((index + direction + tabs.length) % tabs.length, true);
          } else if (event.key === "Home") {
            event.preventDefault();
            activate(0, true);
          } else if (event.key === "End") {
            event.preventDefault();
            activate(tabs.length - 1, true);
          }
        });
      });

      activate(0, false);
    });
  }

  /* ---------- code blocks ---------- */

  function escapeHtml(value) {
    return value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function highlightPython(code) {
    if (code.dataset.highlighted === "true") return;
    var source = code.textContent;
    var token = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b(?:False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\s*\()/g;
    var out = "";
    var last = 0;
    var match;

    while ((match = token.exec(source))) {
      out += escapeHtml(source.slice(last, match.index));
      var text = escapeHtml(match[0]);
      if (match[1]) {
        out += '<span class="tok-com">' + text + "</span>";
      } else if (match[2]) {
        out += '<span class="tok-str">' + text + "</span>";
      } else if (match[3]) {
        out += '<span class="tok-kw">' + text + "</span>";
      } else if (match[4]) {
        out += '<span class="tok-num">' + text + "</span>";
      } else {
        out += '<span class="tok-fn">' + text + "</span>";
      }
      last = match.index + match[0].length;
    }

    out += escapeHtml(source.slice(last));
    code.innerHTML = out;
    code.dataset.highlighted = "true";
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  function initCode() {
    document.querySelectorAll('pre code[data-lang="python"]').forEach(highlightPython);

    document.querySelectorAll(".copy-btn").forEach(function (button) {
      var block = button.closest(".code-block");
      var code = block ? block.querySelector("code") : null;
      if (!code) return;
      var label = button.textContent;

      button.addEventListener("click", function () {
        copyText(code.textContent).then(function (ok) {
          button.textContent = ok ? "คัดลอกแล้ว" : "คัดลอกไม่สำเร็จ";
          window.setTimeout(function () { button.textContent = label; }, 1600);
        });
      });
    });
  }

  /* ---------- search lab ---------- */

  function initSearchLab() {
    var lab = document.querySelector("[data-search-lab]");
    if (!lab) return;

    var graph = {
      MS: { KK: 75, KS: 70, RE: 70 },
      KK: { MS: 75, UT: 115, KS: 120 },
      KS: { MS: 70, KK: 120, SN: 85 },
      RE: { MS: 70 },
      UT: { KK: 115, SN: 150 },
      SN: { KS: 85, UT: 150 }
    };
    var start = "MS";
    var goal = "SN";
    var city = {
      MS: "มหาสารคาม",
      KK: "ขอนแก่น",
      KS: "กาฬสินธุ์",
      RE: "ร้อยเอ็ด",
      UT: "อุดรธานี",
      SN: "สกลนคร"
    };

    var algoButtons = Array.prototype.slice.call(lab.querySelectorAll("[data-algo]"));
    var stepButton = lab.querySelector("[data-lab-step]");
    var autoButton = lab.querySelector("[data-lab-auto]");
    var resetButton = lab.querySelector("[data-lab-reset]");
    var frontierBox = lab.querySelector("[data-lab-frontier]");
    var logBox = lab.querySelector("[data-lab-log]");
    var statusBox = lab.querySelector("[data-lab-status]");
    var expandedBox = lab.querySelector("[data-lab-expanded]");
    var costBox = lab.querySelector("[data-lab-cost]");
    var pathBox = lab.querySelector("[data-lab-path]");
    var nodeElements = Array.prototype.slice.call(lab.querySelectorAll(".graph-node"));
    var edgeElements = Array.prototype.slice.call(lab.querySelectorAll(".graph-edge"));
    var nodeMap = {};
    var edgeMap = {};
    var algo = "bfs";
    var steps = [];
    var index = 0;
    var timer = null;

    nodeElements.forEach(function (el) { nodeMap[el.getAttribute("data-node")] = el; });

    function edgeKey(a, b) {
      return [a, b].sort().join("-");
    }

    edgeElements.forEach(function (el) {
      edgeMap[edgeKey(el.getAttribute("data-a"), el.getAttribute("data-b"))] = el;
    });

    function snapshot(expanded, expandedAll, frontier, path, cost, found, message) {
      return {
        expanded: expanded,
        expandedAll: expandedAll.slice(),
        frontier: frontier.map(function (item) {
          return { node: item.node, cost: item.cost };
        }),
        path: path.slice(),
        cost: cost,
        found: found,
        message: message
      };
    }

    function initialStep() {
      return {
        expanded: null,
        expandedAll: [],
        frontier: [{ node: start, cost: 0 }],
        path: [start],
        cost: 0,
        found: false,
        message: "เริ่มต้นที่ " + start + " (" + city[start] + ") — frontier มี " + start
      };
    }

    function bfsSteps() {
      var frontier = [{ node: start, path: [start], cost: 0 }];
      var reached = {};
      var expandedAll = [];
      var out = [];
      var guard = 0;
      reached[start] = true;

      while (frontier.length && guard < 80) {
        guard += 1;
        var current = frontier.shift();
        expandedAll.push(current.node);

        if (current.node === goal) {
          out.push(snapshot(current.node, expandedAll, frontier, current.path, current.cost, true,
            "ขยาย " + current.node + " — พบเป้าหมาย " + goal + " หยุดค้นหา"));
          return out;
        }

        var added = [];
        Object.keys(graph[current.node]).forEach(function (next) {
          if (reached[next]) return;
          reached[next] = true;
          var weight = graph[current.node][next];
          var path = current.path.concat(next);
          var cost = current.cost + weight;

          if (next === goal) {
            out.push(snapshot(current.node, expandedAll, frontier, path, cost, true,
              "ขยาย " + current.node + " → สร้าง " + next + " ซึ่งเป็นเป้าหมาย — หยุด"));
            return;
          }

          frontier.push({ node: next, path: path, cost: cost });
          added.push(next);
        });

        if (out.length && out[out.length - 1].found) return out;

        out.push(snapshot(current.node, expandedAll, frontier, current.path, current.cost, false,
          "ขยาย " + current.node + " → เพิ่ม " + (added.length ? added.join(", ") : "ไม่มีโหนดใหม่") + " เข้า frontier"));
      }

      return out;
    }

    function dfsSteps() {
      var stack = [{ node: start, path: [start], cost: 0 }];
      var visited = {};
      var expandedAll = [];
      var out = [];
      var guard = 0;
      visited[start] = true;

      while (stack.length && guard < 80) {
        guard += 1;
        var current = stack.pop();
        expandedAll.push(current.node);

        if (current.node === goal) {
          out.push(snapshot(current.node, expandedAll, stack.slice().reverse(), current.path, current.cost, true,
            "ขยาย " + current.node + " — พบเป้าหมาย " + goal + " หยุดค้นหา"));
          return out;
        }

        var entries = Object.keys(graph[current.node]).map(function (key) {
          return [key, graph[current.node][key]];
        });
        var added = [];

        for (var i = entries.length - 1; i >= 0; i -= 1) {
          var next = entries[i][0];
          var weight = entries[i][1];
          if (visited[next]) continue;
          visited[next] = true;
          stack.push({ node: next, path: current.path.concat(next), cost: current.cost + weight });
          added.push(next);
        }

        out.push(snapshot(current.node, expandedAll, stack.slice().reverse(), current.path, current.cost, false,
          "ขยาย " + current.node + " → push " + (added.length ? added.join(", ") : "ไม่มีโหนดใหม่") + " ลง stack"));
      }

      return out;
    }

    function ucsSteps() {
      var frontier = [{ node: start, path: [start], cost: 0 }];
      var best = {};
      var expandedAll = [];
      var out = [];
      var guard = 0;
      best[start] = 0;

      function sortFrontier() {
        frontier.sort(function (a, b) {
          return a.cost - b.cost || a.node.localeCompare(b.node);
        });
      }

      while (frontier.length && guard < 80) {
        guard += 1;
        sortFrontier();
        var current = frontier.shift();
        if (current.cost > (best[current.node] === undefined ? Infinity : best[current.node])) continue;
        expandedAll.push(current.node);

        if (current.node === goal) {
          out.push(snapshot(current.node, expandedAll, frontier, current.path, current.cost, true,
            "ขยาย " + current.node + " (ต้นทุน " + current.cost + ") — พบเป้าหมาย หยุด"));
          return out;
        }

        var added = [];
        Object.keys(graph[current.node]).forEach(function (next) {
          var newCost = current.cost + graph[current.node][next];
          var known = best[next] === undefined ? Infinity : best[next];
          if (newCost < known) {
            best[next] = newCost;
            frontier.push({ node: next, path: current.path.concat(next), cost: newCost });
            added.push(next + " (" + newCost + ")");
          }
        });

        sortFrontier();
        out.push(snapshot(current.node, expandedAll, frontier, current.path, current.cost, false,
          "ขยาย " + current.node + " (ต้นทุน " + current.cost + ") → " + (added.length ? "อัปเดต " + added.join(", ") : "ไม่มีเส้นทางที่ดีขึ้น")));
      }

      return out;
    }

    function buildSteps() {
      if (algo === "dfs") return dfsSteps();
      if (algo === "ucs") return ucsSteps();
      return bfsSteps();
    }

    function render() {
      var step = steps[index];

      nodeElements.forEach(function (el) {
        el.classList.remove("is-expanded", "is-frontier", "is-path", "is-goal");
      });
      edgeElements.forEach(function (el) {
        el.classList.remove("is-active", "is-path");
      });

      step.expandedAll.forEach(function (name) {
        if (nodeMap[name]) nodeMap[name].classList.add("is-expanded");
      });
      step.frontier.forEach(function (item) {
        if (nodeMap[item.node]) nodeMap[item.node].classList.add("is-frontier");
      });

      if (step.found) {
        step.path.forEach(function (name) {
          if (nodeMap[name]) nodeMap[name].classList.add("is-path");
        });
        if (nodeMap[step.path[step.path.length - 1]]) {
          nodeMap[step.path[step.path.length - 1]].classList.add("is-goal");
        }
        for (var i = 0; i < step.path.length - 1; i += 1) {
          var edge = edgeMap[edgeKey(step.path[i], step.path[i + 1])];
          if (edge) edge.classList.add("is-path");
        }
      }

      frontierBox.innerHTML = step.frontier.length
        ? step.frontier.map(function (item) {
            var chip = '<span class="chip' + (item.node === goal ? " chip--goal" : "") + '">' + item.node;
            if (algo === "ucs") chip += " <small>" + item.cost + "</small>";
            return chip + "</span>";
          }).join("")
        : '<span class="chip">ว่าง</span>';

      logBox.innerHTML = steps.slice(0, index + 1).map(function (item) {
        return "<p>" + item.message + "</p>";
      }).join("");
      logBox.scrollTop = logBox.scrollHeight;

      statusBox.textContent = step.found
        ? "พบเส้นทาง " + step.path.join(" → ") + " ต้นทุน " + step.cost
        : (step.expanded ? "ขยาย " + step.expanded : "พร้อมเริ่ม");
      expandedBox.textContent = String(step.expandedAll.length);
      costBox.textContent = step.cost === null || step.cost === undefined ? "—" : String(step.cost);
      pathBox.textContent = step.path.length ? step.path.join(" → ") : "—";

      stepButton.disabled = index >= steps.length - 1;
      autoButton.textContent = timer ? "หยุด" : "เล่นอัตโนมัติ";

      algoButtons.forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.getAttribute("data-algo") === algo));
      });
    }

    function stopAuto() {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
      if (autoButton) autoButton.textContent = "เล่นอัตโนมัติ";
    }

    function stepForward() {
      if (index < steps.length - 1) {
        index += 1;
        render();
        if (steps[index].found) stopAuto();
      }
    }

    function reset() {
      stopAuto();
      steps = [initialStep()].concat(buildSteps());
      index = 0;
      render();
    }

    algoButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        stopAuto();
        algo = button.getAttribute("data-algo");
        steps = [initialStep()].concat(buildSteps());
        index = 0;
        render();
      });
    });

    if (stepButton) {
      stepButton.addEventListener("click", function () {
        stopAuto();
        stepForward();
      });
    }

    if (autoButton) {
      autoButton.addEventListener("click", function () {
        if (timer) {
          stopAuto();
          render();
          return;
        }
        if (index >= steps.length - 1) {
          index = 0;
          render();
        }
        timer = window.setInterval(function () {
          if (index >= steps.length - 1) {
            stopAuto();
            render();
            return;
          }
          stepForward();
        }, reduceMotion ? 950 : 720);
        render();
      });
    }

    if (resetButton) {
      resetButton.addEventListener("click", reset);
    }

    reset();
  }

  /* ---------- exercise progress ---------- */

  function syncProgressCells(progress) {
    document.querySelectorAll("[data-progress-cell]").forEach(function (cell) {
      cell.classList.toggle("is-done", Boolean(progress[cell.getAttribute("data-progress-cell")]));
    });
  }

  function initExerciseProgress() {
    var page = document.querySelector("[data-exercise-page]");
    var hub = document.querySelector("[data-exercise-hub]");
    var home = document.querySelector("[data-home-progress]");
    if (!page && !hub && !home) return;

    var progress = readProgress();

    if (page) {
      var prefix = page.getAttribute("data-exercise-page");
      var cards = Array.prototype.slice.call(document.querySelectorAll(".exercise-card[data-ex]"));
      var total = cards.length;
      var bar = document.querySelector("[data-progress-bar]");
      var text = document.querySelector("[data-progress-text]");
      var message = document.querySelector("[data-exercise-message]");
      var cells = Array.prototype.slice.call(document.querySelectorAll("[data-progress-cell]"));

      function updatePage() {
        var done = cards.filter(function (card) {
          return Boolean(progress[card.getAttribute("data-ex")]);
        }).length;

        if (bar) bar.style.width = (total ? (done / total) * 100 : 0) + "%";
        if (text) text.textContent = done + " / " + total + " ข้อ";
        cells.forEach(function (cell) {
          cell.classList.toggle("is-done", Boolean(progress[cell.getAttribute("data-progress-cell")]));
        });
      }

      cards.forEach(function (card) {
        var key = card.getAttribute("data-ex");
        var checkbox = card.querySelector("input[data-done]");

        function syncCard() {
          var done = Boolean(progress[key]);
          if (checkbox) checkbox.checked = done;
          card.classList.toggle("is-done", done);
        }

        syncCard();

        if (checkbox) {
          checkbox.addEventListener("change", function () {
            if (checkbox.checked) {
              progress[key] = true;
            } else {
              delete progress[key];
            }
            writeProgress(progress);
            syncCard();
            updatePage();
            if (message) message.textContent = "";
          });
        }
      });

      updatePage();

      var resetButton = document.querySelector("[data-reset-progress]");
      if (resetButton) {
        resetButton.addEventListener("click", function () {
          if (!window.confirm("ล้างเครื่องหมาย “ทำแล้ว” ของบทนี้ทั้งหมดหรือไม่?")) return;
          Object.keys(progress).forEach(function (key) {
            if (key.indexOf(prefix + "-") === 0) delete progress[key];
          });
          writeProgress(progress);
          cards.forEach(function (card) {
            var checkbox = card.querySelector("input[data-done]");
            if (checkbox) checkbox.checked = false;
            card.classList.remove("is-done");
          });
          updatePage();
          if (message) message.textContent = "ล้างความคืบหน้าของบทนี้แล้ว";
        });
      }

      var randomButton = document.querySelector("[data-random-exercise]");
      if (randomButton) {
        randomButton.addEventListener("click", function () {
          var remaining = cards.filter(function (card) {
            return !progress[card.getAttribute("data-ex")];
          });

          if (!remaining.length) {
            if (message) message.textContent = "ทำครบทุกข้อแล้ว — กลับไปทบทวนแนวคำตอบได้เลย";
            return;
          }

          var chosen = remaining[Math.floor(Math.random() * remaining.length)];
          chosen.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
          chosen.classList.add("is-flash");
          window.setTimeout(function () { chosen.classList.remove("is-flash"); }, 1300);
          if (message) message.textContent = "สุ่มไปที่ข้อ " + chosen.querySelector(".exercise-num").textContent;
        });
      }
    }

    if (hub) {
      document.querySelectorAll("[data-hub-set]").forEach(function (set) {
        var prefix = set.getAttribute("data-hub-set");
        var total = Number(set.getAttribute("data-total")) || 0;
        var done = countDone(progress, prefix);
        var count = set.querySelector("[data-hub-count]");
        var bar = set.querySelector("[data-hub-bar]");
        if (count) count.textContent = done + " / " + total + " ข้อ";
        if (bar) bar.style.width = (total ? (done / total) * 100 : 0) + "%";
      });
    }

    if (home) {
      var totalHome = 25;
      var doneHome = countDone(progress, "ch1") + countDone(progress, "ch2");
      var homeCount = home.querySelector("[data-home-count]");
      var homeBar = home.querySelector("[data-home-bar]");
      if (homeCount) homeCount.textContent = doneHome + " / " + totalHome;
      if (homeBar) homeBar.style.width = (doneHome / totalHome) * 100 + "%";
    }

    syncProgressCells(progress);
  }

  /* ---------- boot ---------- */

  function boot() {
    initNav();
    initReadingProgress();
    initToc();
    initHeroMap();
    initTabs();
    initCode();
    initSearchLab();
    initExerciseProgress();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
