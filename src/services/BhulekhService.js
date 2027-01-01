import webViewBridge from '../WebViewBridge';

export const BhulekhService = {
  authenticateByClick: () => {
    webViewBridge
      .executeInWebViewB(
        `document.querySelector('.service-dropdown ul > li:nth-child(1) > button')?.click();`
      )
      .catch(() => {});
  },
  getVillages: async (districtCode, tehsilCode) => {
    const villageData = await webViewBridge.executeInWebViewB(
      `return await getVillages("${districtCode}","${tehsilCode}")`
    );
    let parsed = villageData;
    if (typeof villageData === 'string') {
      try {
        parsed = JSON.parse(villageData);
      } catch (e) {
        console.error("Failed to parse villages response", e);
        return [];
      }
    }
    return Array.isArray(parsed) ? parsed : (parsed?.data || []);
  },

  getFasliYears: async (districtCode, tehsilCode, villageCode) => {
    const fasliData = await webViewBridge.executeInWebViewB(
      `return await getFasliYears("${districtCode}","${tehsilCode}","${villageCode}")`
    );
    let parsed = fasliData;
    if (typeof fasliData === 'string') {
      try {
        parsed = JSON.parse(fasliData);
      } catch (e) {
        console.error("Failed to parse fasli data", e);
        return [];
      }
    }
    return parsed;
  },

  searchByKhasra: async (districtCode, tehsilCode, villageCode, searchValue, options = {}) => {
    const result = await webViewBridge.executeInWebViewB(
      `return await getKhasraSearchResult("${districtCode}","${tehsilCode}","${villageCode}","${searchValue}")`
    );
    return options.raw ? result : BhulekhService.parseSearchResult(result);
  },

  searchByKhata: async (districtCode, tehsilCode, villageCode, searchValue, options = {}) => {
    const result = await webViewBridge.executeInWebViewB(
      `return await getKhataSearchResult("${districtCode}","${tehsilCode}","${villageCode}","${searchValue}")`
    );
    return options.raw ? result : BhulekhService.parseSearchResult(result);
  },

  searchByName: async (districtCode, tehsilCode, villageCode, searchValue, options = {}) => {
    const result = await webViewBridge.executeInWebViewB(
      `return await getNameSearchResult("${districtCode}","${tehsilCode}","${villageCode}","${searchValue}")`
    );
    return options.raw ? result : BhulekhService.parseSearchResult(result);
  },

  searchByLandType: async (districtCode, tehsilCode, villageCode, searchValue, options = {}) => {
    const result = await webViewBridge.executeInWebViewB(
      `return await getLandTypeSearchResult("${districtCode}","${tehsilCode}","${villageCode}","${searchValue}")`
    );
    return options.raw ? result : BhulekhService.parseSearchResult(result);
  },

  getAllOwnerSearchResult: async (districtCode, tehsilCode, villageCode, options = {}) => {
    const result = await webViewBridge.executeInWebViewB(
      `return await getAllOwnerSearchResult("${districtCode}","${tehsilCode}","${villageCode}")`
    );
    return options.raw ? result : BhulekhService.parseSearchResult(result);
  },

  parseJsonAsync: (rawText) => {
    if (typeof rawText !== 'string') {
      return Promise.resolve(rawText);
    }
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined') {
      return Promise.resolve(JSON.parse(rawText));
    }

    return new Promise((resolve, reject) => {
      let workerUrl = null;
      let worker = null;
      try {
        const workerCode = `
          self.onmessage = function(e) {
            try {
              const parsed = JSON.parse(e.data);
              self.postMessage({ ok: true, data: parsed });
            } catch (err) {
              self.postMessage({ ok: false, error: err && err.message ? err.message : 'Parse error' });
            }
          };
        `;
        const blob = new Blob([workerCode], { type: 'application/javascript' });
        workerUrl = URL.createObjectURL(blob);
        worker = new Worker(workerUrl);

        worker.onmessage = (event) => {
          worker.terminate();
          URL.revokeObjectURL(workerUrl);
          if (event.data?.ok) {
            resolve(event.data.data);
          } else {
            reject(new Error(event.data?.error || 'Parse error'));
          }
        };

        worker.onerror = () => {
          worker.terminate();
          URL.revokeObjectURL(workerUrl);
          try {
            resolve(JSON.parse(rawText));
          } catch (err) {
            reject(err);
          }
        };

        worker.postMessage(rawText);
      } catch {
        if (worker) worker.terminate();
        if (workerUrl) URL.revokeObjectURL(workerUrl);
        try {
          resolve(JSON.parse(rawText));
        } catch (err) {
          reject(err);
        }
      }
    });
  },

  parseSearchResultAsync: async (result) => {
    try {
      const parsed = await BhulekhService.parseJsonAsync(result);
      return Array.isArray(parsed) ? parsed : (parsed ? [parsed] : []);
    } catch (e) {
      console.error("Failed to parse search result", e);
      return [];
    }
  },

  parseSearchResult: (result) => {
    try {
      let parsed = result;
      if (typeof parsed === 'string') {
        parsed = JSON.parse(parsed);
      }
      return Array.isArray(parsed) ? parsed : (parsed ? [parsed] : []);
    } catch (e) {
      console.error("Failed to parse search result", e);
      return [];
    }
  },

  generateHTMLRoR: async (district, tehsil, village, searchResult, khasraNumber, khataNumber, uniqueCode, fasliYearData) => {
    const districtStr = JSON.stringify(district);
    const tehsilStr = JSON.stringify(tehsil);
    const villageStr = JSON.stringify(village);
    const searchResultStr = JSON.stringify(searchResult);
    const fasliYearDataStr = JSON.stringify(fasliYearData);

    return await webViewBridge.executeInWebViewB(
      `return await generateHTMLRoRString(${districtStr},${tehsilStr},${villageStr},${searchResultStr},"${khasraNumber}","${khataNumber}","${uniqueCode}",${fasliYearDataStr})`
    );
  }
};
