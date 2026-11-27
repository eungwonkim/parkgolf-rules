// 문제 풀이 위젯 — 문서 안(확인 문제)과 문제은행 페이지가 같이 쓴다.
(function () {
  const KEY = 'pg-rules-wrong-v1';
  const NO = ['①', '②', '③', '④'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const getWrong = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const setWrong = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };

  function mount(el, qs, opt) {
    opt = opt || {};
    const st = { qs, i: 0, right: 0, missed: [] };
    function show() {
      if (st.i >= st.qs.length) return done();
      const q0 = st.qs[st.i];
      // 보기 순서를 매번 섞는다 — 정답 위치가 한쪽에 몰리지 않게
      const order = q0.choices.map((_, k) => k);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const q = Object.assign({}, q0, { choices: order.map(k => q0.choices[k]), answer: order.indexOf(q0.answer) });
      el.innerHTML = `
        <div class="meta"><span>${st.i + 1} / ${st.qs.length}</span><span>맞힌 문제 ${st.right}</span></div>
        <div class="progress"><i style="width:${(st.i / st.qs.length) * 100}%"></i></div>
        <p class="q">${esc(q.q)}</p>
        <div class="grid">${q.choices.map((c, k) => `<button class="big choice" data-k="${k}"><span class="no">${NO[k]}</span><span>${esc(c)}</span></button>`).join('')}</div>
        <div class="fb" aria-live="polite"></div>`;
      el.querySelectorAll('.choice').forEach(b => b.onclick = () => answer(q, +b.dataset.k));
    }
    function answer(q, k) {
      const ok = k === q.answer;
      const w = new Set(getWrong());
      if (ok) { st.right++; w.delete(q.id); } else { st.missed.push(q); w.add(q.id); }
      setWrong([...w]);
      el.querySelectorAll('.choice').forEach(b => {
        const kk = +b.dataset.k; b.disabled = true;
        if (kk === q.answer) b.classList.add('right'); else if (kk === k) b.classList.add('wrong');
      });
      const fig = q.fig && opt.showFig ? `<figure><img src="fig-${q.fig}.svg" alt="설명 그림"></figure>` : '';
      const doc = opt.linkDoc && q.note ? ` · <a href="${q.note}.html">문서 「${esc(q.noteTitle || q.note)}」</a>` : '';
      const last = st.i + 1 >= st.qs.length;
      el.querySelector('.fb').innerHTML = `
        <p class="verdict ${ok ? 'ok' : 'no'}">${ok ? '정답이에요!' : `아쉬워요 — 정답은 ${NO[q.answer]}`}</p>
        <p>${esc(q.why)}</p>
        <p class="refs">근거: ${/^(제|벌타)/.test(q.ref) ? '경기규칙 ' : ''}${esc(q.ref)}${doc}</p>${fig}
        <div class="row"><button class="big primary nx">${last ? '결과 보기' : '다음 문제'}</button></div>`;
      const nx = el.querySelector('.nx'); nx.onclick = () => { st.i++; show(); if (opt.onStep) opt.onStep(); }; nx.focus();
    }
    function done() {
      el.innerHTML = `
        <p style="margin:0">${st.qs.length}문제 중</p><p class="score">${st.right}개 정답</p>
        ${st.missed.length ? `<p>틀린 문제</p><ul>${st.missed.map(q => `<li>${esc(q.q)}<br><span class="refs">정답 ${NO[q.answer]} ${esc(q.choices[q.answer])} · ${esc(q.ref)}${opt.linkDoc && q.note ? ` · <a href="${q.note}.html">문서 보기</a>` : ''}</span></li>`).join('')}</ul>` : '<p>모두 맞히셨어요!</p>'}
        <div class="row">${st.missed.length ? '<button class="big primary again">틀린 문제만 다시</button>' : ''}<button class="big re">처음부터 다시</button>${opt.onHome ? '<button class="big hm">다른 묶음 고르기</button>' : ''}</div>`;
      const a = el.querySelector('.again'); if (a) a.onclick = () => mount(el, st.missed.slice(), opt);
      el.querySelector('.re').onclick = () => mount(el, st.qs.slice(), opt);
      const h = el.querySelector('.hm'); if (h) h.onclick = opt.onHome;
    }
    show();
  }
  window.PGQuiz = { mount, getWrong };
})();
