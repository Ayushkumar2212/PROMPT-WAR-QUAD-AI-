'use strict';
/*
 * FASAL RAKSHAK — Frontend API client
 * -----------------------------------
 * A tiny, dependency-free wrapper around the REST API served by server.js.
 * It is fully additive: the app keeps working offline-first from localStorage,
 * and this layer simply adds cloud/REST access when the backend is reachable.
 *
 * Usage (browser console or inside the app):
 *   FasalAPI.health().then(console.log)
 *   FasalAPI.plan({ district:'Patna', season:'Rabi', crop:'wheat', land:15, unit:'Kattha' }).then(console.log)
 *   FasalAPI.saveFarmer({ userId:'FR-1024', mobile:'9876543210', name:'Ramesh' })
 */
(function (global) {
  var BASE = global.FASAL_API_BASE || '';
  var TIMEOUT = 6000;

  function url(p) { return BASE + p; }

  function request(method, p, body) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open(method, url(p), true);
      xhr.timeout = TIMEOUT;
      xhr.setRequestHeader('Accept', 'application/json');
      if (body !== undefined) xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.onload = function () {
        var out = null;
        try { out = JSON.parse(xhr.responseText); } catch (e) { out = xhr.responseText; }
        if (xhr.status >= 200 && xhr.status < 300) resolve(out);
        else reject({ status: xhr.status, error: out });
      };
      xhr.onerror = function () { reject({ status: 0, error: 'network' }); };
      xhr.ontimeout = function () { reject({ status: 0, error: 'timeout' }); };
      xhr.send(body !== undefined ? JSON.stringify(body) : null);
    });
  }

  function online() { return !!global.navigator && global.navigator.onLine !== false; }

  var FasalAPI = {
    base: BASE,
    setBase: function (b) { BASE = b || ''; this.base = BASE; return this; },
    isOnline: online,

    get: function (p) { return request('GET', p); },

    /* ---- catalogue ---- */
    health:        function () { return request('GET', '/api/health'); },
    meta:          function () { return request('GET', '/api/meta'); },
    districts:     function () { return request('GET', '/api/districts'); },
    blocks:        function () { return request('GET', '/api/blocks'); },
    crops:         function () { return request('GET', '/api/crops'); },
    sellers:       function () { return request('GET', '/api/sellers'); },
    schemes:       function () { return request('GET', '/api/schemes'); },
    scanPresets:   function () { return request('GET', '/api/scan-presets'); },
    mrp:           function () { return request('GET', '/api/mrp'); },

    /* ---- compute (server-side) ---- */
    plan:          function (params) { return request('POST', '/api/plan', params); },
    checkScan:     function (data) { return request('POST', '/api/scan/check', data); },

    /* ---- farmers CRUD ---- */
    listFarmers:   function () { return request('GET', '/api/farmers'); },
    getFarmer:     function (id) { return request('GET', '/api/farmers/' + encodeURIComponent(id)); },
    saveFarmer:    function (f) { return request('POST', '/api/farmers', f); },
    updateFarmer:  function (id, f) { return request('PUT', '/api/farmers/' + encodeURIComponent(id), f); },
    deleteFarmer:  function (id) { return request('DELETE', '/api/farmers/' + encodeURIComponent(id)); },

    /* Convenience: is the backend up? never throws. */
    available: function () {
      return this.health().then(function () { return true; }).catch(function () { return false; });
    }
  };

  global.FasalAPI = FasalAPI;
})(typeof window !== 'undefined' ? window : this);
