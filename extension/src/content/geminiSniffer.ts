(function() {
  const originalFetch = window.fetch;
  window.fetch = async function(...args) {
    const response = await originalFetch.apply(this, args);
    const url = args[0];
    if (typeof url === 'string' && url.includes('batchexecute')) {
      try {
        const clone = response.clone();
        const text = await clone.text();
        window.postMessage({
          type: 'GEMINI_RPC_DATA',
          url: url,
          payload: text
        }, '*');
      } catch (e) {}
    }
    return response;
  };

  const originalOpen = XMLHttpRequest.prototype.open;
  const originalSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function(method: any, url: any) {
    (this as any)._url = url;
    return originalOpen.apply(this, arguments as any);
  };
  XMLHttpRequest.prototype.send = function() {
    this.addEventListener('load', function() {
      if (typeof (this as any)._url === 'string' && (this as any)._url.includes('batchexecute')) {
        try {
          window.postMessage({
            type: 'GEMINI_RPC_DATA',
            url: (this as any)._url,
            payload: this.responseText
          }, '*');
        } catch (e) {}
      }
    });
    return originalSend.apply(this, arguments as any);
  };

  function sendToken() {
    try {
      const at = (window as any).WIZ_global_data?.SNlM0e;
      if (at) {
        window.postMessage({
          type: 'GEMINI_TOKEN',
          token: at
        }, '*');
        return true;
      }
    } catch (e) {}
    return false;
  }
  if (!sendToken()) {
    const interval = setInterval(() => {
      if (sendToken()) clearInterval(interval);
    }, 500);
    setTimeout(() => clearInterval(interval), 15000);
  }
})();
