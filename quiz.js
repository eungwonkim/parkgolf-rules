// 문제 풀이 위젯 — 문서 안(확인 문제)과 문제은행 페이지가 같이 쓴다.
// opt.mock = 모의고사: 고를 때마다 바로 다음 문제, 끝에서 한꺼번에 채점(100점 환산 · 과목별 정답률).
(function () {
  const KEY = 'pg-rules-wrong-v1', SKEY = 'pg-rules-stat-v1';
  const NO = ['①', '②', '③', '④'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || d); } catch (e) { return JSON.parse(d); } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const getWrong = () => load(KEY, '[]');
  const getStat = () => load(SKEY, '{}');

  function record(q, ok) {
    const w = new Set(getWrong());
    if (ok) w.delete(q.id); else w.add(q.id);
    save(KEY, [...w]);
    if (q.subj) { const s = getStat(); const t = s[q.subj] || [0, 0]; s[q.subj] = [t[0] + (ok ? 1 : 0), t[1] + 1]; save(SKEY, s); }
  }

  function mount(el, qs, opt) {
    opt = opt || {};
    const st = { qs, i: 0, right: 0, missed: [], res: [] };
    function show() {
      if (st.i >= st.qs.length) return done();
      const q0 = st.qs[st.i];
      // 보기 순서를 매번 섞는다 — 정답 위치가 한쪽에 몰리지 않게
      const order = q0.choices.map((_, k) => k);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const q = Object.assign({}, q0, { choices: order.map(k => q0.choices[k]), answer: order.indexOf(q0.answer) });
      el.innerHTML = `
        <div class="meta"><span>${opt.mock ? '모의고사 ' : ''}${st.i + 1} / ${st.qs.length}</span><span>${opt.mock ? esc(q.subj || '') : '맞힌 문제 ' + st.right}</span></div>
        <div class="progress"><i style="width:${(st.i / st.qs.length) * 100}%"></i></div>
        <p class="q">${esc(q.q)}</p>
        <div class="grid">${q.choices.map((c, k) => `<button class="big choice" data-k="${k}"><span class="no">${NO[k]}</span><span>${esc(c)}</span></button>`).join('')}</div>
        <div class="fb" aria-live="polite"></div>`;
      el.querySelectorAll('.choice').forEach(b => b.onclick = () => answer(q, +b.dataset.k));
    }
    function answer(q, k) {
      const ok = k === q.answer;
      if (ok) st.right++; else st.missed.push(Object.assign({}, q, { picked: k }));
      st.res.push({ q, ok });
      record(q, ok);
      if (opt.mock) { st.i++; show(); if (opt.onStep) opt.onStep(); return; }
      el.querySelectorAll('.choice').forEach(b => {
        const kk = +b.dataset.k; b.disabled = true;
        if (kk === q.answer) b.classList.add('right'); else if (kk === k) b.classList.add('wrong');
      });
      const fig = q.fig && opt.showFig ? `<figure><img src="fig-${q.fig}.svg" alt="설명 그림"></figure>` : '';
      const last = st.i + 1 >= st.qs.length;
      el.querySelector('.fb').innerHTML = `
        <p class="verdict ${ok ? 'ok' : 'no'}">${ok ? '정답이에요!' : `아쉬워요 — 정답은 ${NO[q.answer]}`}</p>
        <p>${esc(q.why)}</p>
        <p class="refs">${refline(q)}</p>${fig}
        <div class="row"><button class="big primary nx">${last ? '결과 보기' : '다음 문제'}</button></div>`;
      const nx = el.querySelector('.nx'); nx.onclick = () => { st.i++; show(); if (opt.onStep) opt.onStep(); }; nx.focus();
    }
    function refline(q) {
      const doc = opt.linkDoc && q.note ? ` · <a href="${q.note}.html">문서 「${esc(q.noteTitle || q.note)}」</a>` : '';
      return `근거: ${/^(제|벌타)/.test(q.ref) ? '경기규칙 ' : ''}${esc(q.ref)}${doc}`;
    }
    function subjTable() {
      const subs = [...new Set(st.res.map(r => r.q.subj).filter(Boolean))];
      if (subs.length < 2) return '';
      const rows = subs.map(s => { const r = st.res.filter(x => x.q.subj === s), n = r.filter(x => x.ok).length;
        const p = Math.round(n / r.length * 100);
        return `<tr><td>${esc(s)}</td><td>${n} / ${r.length}</td><td><span class="bar"><i style="width:${p}%;background:${p >= 60 ? 'var(--green)' : 'var(--red)'}"></i></span> ${p}%</td></tr>`; }).join('');
      return `<h2>과목별 정답률</h2><table class="subj"><tbody>${rows}</tbody></table><p class="refs">빨간 막대(60% 미만) 과목은 문서부터 다시 읽어 보세요. 대문 › 「자격증 대비 안내」에 과목별 문서가 있어요.</p>`;
    }
    function done() {
      const n = st.qs.length, sc = Math.round(st.right / n * 100);
      const head = opt.mock
        ? `<p style="margin:0">모의고사 ${n}문항 · ${st.right}개 정답</p><p class="score">${sc}점</p><p class="verdict ${sc >= 60 ? 'ok' : 'no'}">${sc >= 60 ? '합격선(60점) 넘었어요' : '합격선 60점까지 ' + (60 - sc) + '점 남았어요'}</p>`
        : `<p style="margin:0">${n}문제 중</p><p class="score">${st.right}개 정답</p>`;
      const miss = st.missed.length
        ? `<h2>틀린 문제</h2><ul>${st.missed.map(q => `<li>${esc(q.q)}<br><span class="refs">${q.picked != null && opt.mock ? `고른 답 ${NO[q.picked]} ${esc(q.choices[q.picked])} → ` : ''}정답 ${NO[q.answer]} ${esc(q.choices[q.answer])}${opt.mock ? '<br>' + esc(q.why) : ''}<br>${refline(q)}</span></li>`).join('')}</ul>`
        : '<p>모두 맞히셨어요!</p>';
      el.innerHTML = `${head}${subjTable()}${miss}
        <div class="row">${st.missed.length ? '<button class="big primary again">틀린 문제만 다시</button>' : ''}<button class="big re">${opt.mock ? '같은 문제 다시' : '처음부터 다시'}</button>${opt.onHome ? '<button class="big hm">처음 화면으로</button>' : ''}</div>`;
      const a = el.querySelector('.again'); if (a) a.onclick = () => mount(el, st.missed.map(q => st.qs.find(x => x.id === q.id)), Object.assign({}, opt, { mock: false }));
      el.querySelector('.re').onclick = () => mount(el, st.qs.slice(), opt);
      const h = el.querySelector('.hm'); if (h) h.onclick = opt.onHome;
    }
    show();
  }
  // 직접 써 보기 — 질문 → 써 보기 → 모범 답안 · 핵심어 스스로 체크
  function write(el, cards, opt) {
    opt = opt || {};
    const st = { i: 0, got: 0, all: 0 };
    function show() {
      if (st.i >= cards.length) return done();
      const c = cards[st.i];
      el.innerHTML = `<div class="write">
        <div class="meta"><span>${st.i + 1} / ${cards.length} · ${esc(c.kind)}</span><span>${esc(c.subj || '')}</span></div>
        <div class="progress"><i style="width:${(st.i / cards.length) * 100}%"></i></div>
        <p class="prompt">${esc(c.prompt)}</p>
        <textarea aria-label="내 답 쓰기" placeholder="여기에 내 답을 써 보세요. (저장되지 않아요 — 종이에 써도 돼요)"></textarea>
        <div class="row"><button class="big primary sh">모범 답안 보기</button></div><div class="ans" aria-live="polite"></div></div>`;
      el.querySelector('.sh').onclick = () => {
        el.querySelector('.sh').parentNode.remove();
        const doc = opt.linkDoc && c.note ? ` · <a href="${c.note}.html">문서 「${esc(c.noteTitle || c.note)}」</a>` : '';
        el.querySelector('.ans').innerHTML = `<div class="model"><b>모범 답안</b><br>${esc(c.model)}</div>
          <p style="margin:.8rem 0 .2rem"><b>내 답에 들어 있는 핵심어에 체크</b></p>
          <ul class="keys">${c.keys.map((k, n) => `<li><label><input type="checkbox" data-n="${n}">${esc(k)}</label></li>`).join('')}</ul>
          <p class="refs">근거: ${/^(제|벌타)/.test(c.ref) ? '경기규칙 ' : ''}${esc(c.ref)}${doc}</p>
          <div class="row"><button class="big primary nx">${st.i + 1 >= cards.length ? '결과 보기' : '다음 카드'}</button></div>`;
        el.querySelector('.nx').onclick = () => {
          st.got += el.querySelectorAll('.keys input:checked').length; st.all += c.keys.length;
          st.i++; show(); if (opt.onStep) opt.onStep();
        };
      };
    }
    function done() {
      const p = st.all ? Math.round(st.got / st.all * 100) : 0;
      el.innerHTML = `<p style="margin:0">카드 ${cards.length}장 · 핵심어 ${st.all}개 중</p><p class="score">${st.got}개 (${p}%)</p>
        <p>빠뜨린 핵심어가 많은 카드는 문서를 다시 읽고 한 번 더 써 보세요. 서술형은 <b>숫자 · 벌타 · 처리 순서</b>가 들어가면 점수가 나와요.</p>
        <div class="row"><button class="big primary re">다시 쓰기</button>${opt.onHome ? '<button class="big hm">처음 화면으로</button>' : ''}</div>`;
      el.querySelector('.re').onclick = () => write(el, cards, opt);
      const h = el.querySelector('.hm'); if (h) h.onclick = opt.onHome;
    }
    show();
  }
  window.PGQuiz = { mount, getWrong, getStat, write };
})();
