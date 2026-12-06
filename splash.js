
    const TARGET_URL = 'https://nfsu2.xyz/';
    const params = new URLSearchParams(window.location.search);
    const isError = params.get('error') === '1';
    const dot = document.getElementById('dot');
    const msg = document.getElementById('msg');
    const retryBtn = document.getElementById('retry');

    function connect() {
      dot.className = 'dot';
      msg.textContent = 'Connecting to Underground 2 Revived…';
      retryBtn.hidden = true;
      if (window.electronAPI && window.electronAPI.loadSite) {
        window.electronAPI.loadSite(TARGET_URL);
      } else {
        window.location.href = TARGET_URL;
      }
    }

    retryBtn.addEventListener('click', connect);

    if (isError) {
      dot.className = 'dot err';
      msg.textContent = 'Could not reach nfsu2.xyz. Check your internet connection.';
      retryBtn.hidden = false;
    } else {
      connect();
    }
