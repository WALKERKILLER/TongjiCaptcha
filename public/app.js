(() => {
  const containerEl = document.getElementById('container');
  const loadingEl = document.getElementById('loading');
  const captchaBoxEl = document.getElementById('captchaBox');
  const promptEl = document.getElementById('prompt');
  const gridEl = document.getElementById('grid');
  const messageEl = document.getElementById('message');
  const refreshBtn = document.getElementById('refreshBtn');
  const submitBtn = document.getElementById('submitBtn');

  let challenge = null;
  let selectedIndexes = [];
  let isSuccess = false;
  let loading = false;

  let traceData = [];

  const setLoading = (value) => {
    loading = value;
    refreshBtn.disabled = value;
    submitBtn.disabled = value;
  };

  const setMessage = (text, ok) => {
    messageEl.textContent = text || '';
    messageEl.className = 'message';
    if (!text) return;
    messageEl.classList.add(ok ? 'success' : 'error');
  };

  const setPrompt = () => {
    if (!challenge) {
      promptEl.textContent = '';
      return;
    }
    if (challenge.questionType === 'TONGJI_IN') {
      promptEl.textContent = '选择下列在同济校内的有：';
      return;
    }
    promptEl.innerHTML = '选择下列 <strong>不在</strong> 同济校内的有：';
  };

  const renderGrid = () => {
    gridEl.innerHTML = '';
    if (!challenge) return;

    challenge.images.forEach((imgUrl, index) => {
      const itemEl = document.createElement('div');
      itemEl.className = 'grid-item';

      const imgEl = document.createElement('img');
      imgEl.src = imgUrl;
      imgEl.alt = 'captcha part';
      imgEl.draggable = false;

      itemEl.appendChild(imgEl);

      itemEl.addEventListener('click', () => {
        if (!challenge || loading || isSuccess) return;
        toggleSelect(index);
        syncSelectionUI();
      });

      gridEl.appendChild(itemEl);
    });

    syncSelectionUI();
  };

  const toggleSelect = (index) => {
    if (selectedIndexes.includes(index)) {
      selectedIndexes = selectedIndexes.filter((i) => i !== index);
    } else {
      selectedIndexes.push(index);
    }
  };

  const syncSelectionUI = () => {
    const items = gridEl.querySelectorAll('.grid-item');
    items.forEach((el, index) => {
      const selected = selectedIndexes.includes(index);
      const existingOverlay = el.querySelector('.overlay');

      if (selected) {
        if (!existingOverlay) {
          const overlay = document.createElement('div');
          overlay.className = 'overlay';
          const check = document.createElement('div');
          check.className = 'checkmark';
          check.textContent = '✓';
          overlay.appendChild(check);
          el.appendChild(overlay);
        }
      } else if (existingOverlay) {
        existingOverlay.remove();
      }
    });
  };

  const handleMouseMove = (e) => {
    if (!challenge || isSuccess) return;
    if (traceData.length > 500) return;
    traceData.push([Date.now(), e.clientX, e.clientY]);
  };

  const showLoading = () => {
    loadingEl.hidden = false;
    captchaBoxEl.hidden = true;
  };

  const showCaptcha = () => {
    loadingEl.hidden = true;
    captchaBoxEl.hidden = false;
  };

  const fetchCaptcha = async () => {
    setLoading(true);
    setMessage('');
    isSuccess = false;
    selectedIndexes = [];
    traceData = [];
    showLoading();

    try {
      const res = await fetch('/api/captcha');
      if (!res.ok) throw new Error('Network response was not ok');
      challenge = await res.json();
      setPrompt();
      renderGrid();
      showCaptcha();
    } catch (error) {
      console.error('Failed to fetch captcha:', error);
      challenge = null;
      showCaptcha();
      setMessage('加载验证码失败', false);
    } finally {
      setLoading(false);
    }
  };

  const verifyCaptcha = async () => {
    if (!challenge) return;
    setLoading(true);

    try {
      const body = {
        puzzle_token: challenge.puzzle_token,
        selected_indices: selectedIndexes,
      };

      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (data.success) {
        isSuccess = true;
        const timeSec = typeof data.duration === 'number' ? (data.duration / 1000).toFixed(2) : '';
        setMessage(timeSec ? `验证通过 (耗时: ${timeSec}s)` : '验证通过', true);
        if (data.token) console.log('pass_token:', data.token);
      } else {
        isSuccess = false;
        setMessage(data.message || '验证失败', false);
        setTimeout(() => {
          if (!isSuccess) fetchCaptcha();
        }, 1500);
      }
    } catch (error) {
      console.error('Verification failed:', error);
      setMessage('验证请求出错', false);
    } finally {
      setLoading(false);
    }
  };

  containerEl.addEventListener('mousemove', handleMouseMove);
  refreshBtn.addEventListener('click', fetchCaptcha);
  submitBtn.addEventListener('click', verifyCaptcha);

  fetchCaptcha();
})();
