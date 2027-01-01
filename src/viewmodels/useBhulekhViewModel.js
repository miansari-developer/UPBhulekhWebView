import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import districtsData from '../assets/districts.json';
import tehsilsData from '../assets/tehsils.json';
import { BhulekhService } from '../services/BhulekhService';
import { CacheService } from '../services/CacheService';

const LAST_LOCATION_KEY = 'last_selected_location';
const RECENT_DISTRICTS_KEY = 'recent_districts';
const RECENT_TEHSILS_KEY = 'recent_tehsils';
const RECENT_VILLAGES_KEY = 'recent_villages';
const RECENT_LOCATIONS_KEY = 'recent_locations';
const DETAIL_HTML_SESSION_KEY = 'last_detail_html';
const THEME_KEY = 'app_theme';
const FASLI_CACHE_TTL_MS = 48 * 60 * 60 * 1000;
const SEARCH_RESULT_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const getLocationKey = (district, tehsil, village) =>
  `${district?.district_code_census || ''}_${tehsil?.tehsil_code_census || ''}_${getVillageCode(village)}`;

const loadRecentLocations = () => {
  const saved = readJsonStorage(RECENT_LOCATIONS_KEY, []);
  if (!Array.isArray(saved)) return [];
  return saved.filter(
    (entry) =>
      entry?.district?.district_code_census &&
      entry?.tehsil?.tehsil_code_census &&
      entry?.village &&
      getVillageCode(entry.village)
  );
};

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
};

const getVillageCode = (village) =>
  village?.village_code_census || village?.vcode || '';

const readJsonStorage = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
};

const loadInitialLocation = () => {
  const saved = readJsonStorage(LAST_LOCATION_KEY, null);
  if (!saved || !saved.district?.district_code_census) {
    return { district: null, tehsil: null, village: null, villages: [] };
  }

  const district =
    districtsData.find(
      (d) => d.district_code_census === saved.district.district_code_census
    ) || null;

  if (!district) {
    return { district: null, tehsil: null, village: null, villages: [] };
  }

  const tehsilList = tehsilsData[district.district_code_census] || [];
  const tehsil = saved.tehsil?.tehsil_code_census
    ? tehsilList.find(
      (t) => t.tehsil_code_census === saved.tehsil.tehsil_code_census
    ) || null
    : null;

  if (!tehsil) {
    return { district, tehsil: null, village: null, villages: [] };
  }

  const cacheKey = `village_${district.district_code_census}_${tehsil.tehsil_code_census}`;
  const cachedVillages = readJsonStorage(cacheKey, []);
  const villages = Array.isArray(cachedVillages) ? cachedVillages : [];
  const village = saved.village && getVillageCode(saved.village) ? saved.village : null;

  return { district, tehsil, village, villages };
};

const saveLastLocation = (district, tehsil, village) => {
  if (!district) {
    localStorage.removeItem(LAST_LOCATION_KEY);
    return;
  }
  localStorage.setItem(
    LAST_LOCATION_KEY,
    JSON.stringify({ district, tehsil, village })
  );
};

const sortWithSelectionAndRecents = (list, getKey, selectedKey, recentKeys) => {
  const recentSet = new Set(recentKeys);
  const selected = [];
  const recents = [];
  const others = [];

  for (const item of list) {
    const key = getKey(item);
    if (selectedKey && key === selectedKey) {
      selected.push(item);
    } else if (recentSet.has(key)) {
      recents.push(item);
    } else {
      others.push(item);
    }
  }

  recents.sort((a, b) => recentKeys.indexOf(getKey(a)) - recentKeys.indexOf(getKey(b)));
  return [...selected, ...recents, ...others];
};

const isFasliDataValid = (data) => {
  if (Array.isArray(data)) return data.length > 0;
  return Boolean(data && typeof data === 'object' && Object.keys(data).length > 0);
};

export const useBhulekhViewModel = () => {
  const [theme, setTheme] = useState(getInitialTheme);
  const [initialLocation] = useState(loadInitialLocation);
  const [selectedDistrict, setSelectedDistrict] = useState(initialLocation.district);
  const [selectedTehsil, setSelectedTehsil] = useState(initialLocation.tehsil);
  const [selectedVillage, setSelectedVillage] = useState(initialLocation.village);
  const [villages, setVillages] = useState(initialLocation.villages);
  const [fasliYearData, setFasliYearData] = useState([]);
  const [fasliYear, setFasliYear] = useState('999');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchBy, setSearchBy] = useState('khasra');
  const [searchValue, setSearchValue] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [allOwners, setAllOwners] = useState([]);
  const [selectedResult, setSelectedResult] = useState(null);
  const [detailHtml, setDetailHtml] = useState(() => {
    try {
      return sessionStorage.getItem(DETAIL_HTML_SESSION_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isSearchingResults, setIsSearchingResults] = useState(false);
  const [isFetchingOwners, setIsFetchingOwners] = useState(false);
  const [searchPhase, setSearchPhase] = useState('idle'); // 'idle' | 'fetching' | 'parsing'
  const [lastSearchFromCache, setLastSearchFromCache] = useState(false);
  const [isFetchingVillages, setIsFetchingVillages] = useState(false);
  const [villageFetchError, setVillageFetchError] = useState(null);
  const [toast, setToast] = useState({ show: false, message: '' });
  const toastTimeout = useRef(null);
  const fasliLoadedForRef = useRef(null);
  const authCalledRef = useRef(false);
  const villageCacheRef = useRef(new Map());
  const inFlightVillagesRef = useRef(new Map());
  const fasliCacheRef = useRef(new Map());
  const inFlightFasliRef = useRef(new Map());
  const searchResultCacheRef = useRef(new Map());
  const ownersCacheRef = useRef(new Map());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, []);

  const showToast = useCallback((message) => {
    setToast({ show: true, message });
    if (toastTimeout.current) {
      clearTimeout(toastTimeout.current);
    }
    toastTimeout.current = setTimeout(() => {
      setToast({ show: false, message: '' });
    }, 3000);
  }, []);

  const [recentDistricts, setRecentDistricts] = useState(() =>
    readJsonStorage(RECENT_DISTRICTS_KEY, [])
  );

  const [recentTehsils, setRecentTehsils] = useState(() =>
    readJsonStorage(RECENT_TEHSILS_KEY, [])
  );

  const [recentVillages, setRecentVillages] = useState(() =>
    readJsonStorage(RECENT_VILLAGES_KEY, [])
  );

  const [recentLocations, setRecentLocations] = useState(loadRecentLocations);

  // Memoized lists for performance and filtering
  const sortedDistricts = useMemo(() => {
    return [...districtsData].sort((a, b) =>
      a.district_name_english.localeCompare(b.district_name_english)
    );
  }, []);

  const getFilteredDistricts = useCallback(
    (query = '') => {
      let list = sortedDistricts;
      const trimmed = query.trim();
      if (trimmed) {
        const lowerSearch = trimmed.toLowerCase();
        list = sortedDistricts.filter(
          (d) =>
            d.district_name.includes(trimmed) ||
            d.district_name.includes(lowerSearch) ||
            d.district_name_english.toLowerCase().includes(lowerSearch) ||
            d.district_code_census.includes(trimmed)
        );
      }
      return sortWithSelectionAndRecents(
        list,
        (d) => d.district_code_census,
        selectedDistrict?.district_code_census,
        recentDistricts
      );
    },
    [sortedDistricts, selectedDistrict, recentDistricts]
  );

  const filteredDistricts = useMemo(
    () => getFilteredDistricts(searchTerm),
    [getFilteredDistricts, searchTerm]
  );

  const currentTehsils = useMemo(() => {
    if (!selectedDistrict) return [];
    const tehsils = tehsilsData[selectedDistrict.district_code_census] || [];
    return [...tehsils].sort((a, b) =>
      a.tehsil_name_english.localeCompare(b.tehsil_name_english)
    );
  }, [selectedDistrict]);

  const getFilteredTehsils = useCallback(
    (query = '') => {
      let list = currentTehsils;
      const trimmed = query.trim();
      if (trimmed) {
        const lowerSearch = trimmed.toLowerCase();
        list = currentTehsils.filter(
          (t) =>
            t.tehsil_name.includes(trimmed) ||
            t.tehsil_name.includes(lowerSearch) ||
            t.tehsil_name_english.toLowerCase().includes(lowerSearch) ||
            t.tehsil_code_census.includes(trimmed)
        );
      }
      return sortWithSelectionAndRecents(
        list,
        (t) => t.tehsil_code_census,
        selectedTehsil?.tehsil_code_census,
        recentTehsils
      );
    },
    [currentTehsils, selectedTehsil, recentTehsils]
  );

  const filteredTehsils = useMemo(
    () => getFilteredTehsils(searchTerm),
    [getFilteredTehsils, searchTerm]
  );

  const getFilteredVillages = useCallback(
    (query = '') => {
      let list = villages;
      const trimmed = query.trim();
      if (trimmed) {
        const lowerSearch = trimmed.toLowerCase();
        list = villages.filter((v) => {
          const nameEng = v.vname_eng || v.village_name_english || v.tname_eng || '';
          const nameHi = v.vname || v.village_name || v.tname || '';
          const code = getVillageCode(v);
          return (
            nameEng.toLowerCase().includes(lowerSearch) ||
            nameHi.includes(trimmed) ||
            nameHi.includes(lowerSearch) ||
            String(code).includes(trimmed)
          );
        });
      }
      return sortWithSelectionAndRecents(
        list,
        getVillageCode,
        getVillageCode(selectedVillage),
        recentVillages
      );
    },
    [villages, selectedVillage, recentVillages]
  );

  const filteredVillages = useMemo(
    () => getFilteredVillages(searchTerm),
    [getFilteredVillages, searchTerm]
  );

  // Actions
  const handleDistrictSelect = (district) => {
    const isSameDistrict =
      selectedDistrict?.district_code_census === district.district_code_census;

    setSelectedDistrict(district);

    // Update recent districts
    const updatedRecents = [
      district.district_code_census,
      ...recentDistricts.filter((code) => code !== district.district_code_census),
    ].slice(0, 10);

    setRecentDistricts(updatedRecents);
    localStorage.setItem(RECENT_DISTRICTS_KEY, JSON.stringify(updatedRecents));

    if (!isSameDistrict) {
      setSelectedTehsil(null);
      setSelectedVillage(null);
      setVillages([]);
      setVillageFetchError(null);
      setFasliYearData([]);
      fasliLoadedForRef.current = null;
      saveLastLocation(district, null, null);
    } else {
      saveLastLocation(district, selectedTehsil, selectedVillage);
    }

    setIsSearching(false);
    setSearchTerm('');
    BhulekhService.authenticateByClick();
    authCalledRef.current = true;
  };

  const fetchVillagesForTehsil = useCallback(
    async (district, tehsil) => {
      if (!district || !tehsil) return;

      setVillageFetchError(null);
      const districtCode = district.district_code_census;
      const tehsilCode = tehsil.tehsil_code_census;
      const cacheKey = `village_${districtCode}_${tehsilCode}`;

      // 1. Return from in-memory cache if available
      const memoryCached = villageCacheRef.current.get(cacheKey);
      if (Array.isArray(memoryCached) && memoryCached.length > 0) {
        setVillages(memoryCached);
        console.log('Villages from in-memory cache', cacheKey, "-->", JSON.stringify(memoryCached, null, 2));
        return;
      }

      // 2. Return from IndexedDB / legacy localStorage cache if available
      const cachedVillages = await CacheService.get(cacheKey);
      if (Array.isArray(cachedVillages) && cachedVillages.length > 0) {
        villageCacheRef.current.set(cacheKey, cachedVillages);
        setVillages(cachedVillages);
        return;
      }

      // 3. Deduplicate concurrent network fetches for the same district + tehsil
      setVillages([]);
      setIsFetchingVillages(true);
      try {
        let requestPromise = inFlightVillagesRef.current.get(cacheKey);
        if (!requestPromise) {
          requestPromise = BhulekhService.getVillages(districtCode, tehsilCode);
          inFlightVillagesRef.current.set(cacheKey, requestPromise);
        }

        const villageData = await requestPromise;
        if (Array.isArray(villageData) && villageData.length > 0) {
          villageCacheRef.current.set(cacheKey, villageData);
          await CacheService.set(cacheKey, villageData);
        }
        setVillages(Array.isArray(villageData) ? villageData : []);
      } catch (e) {
        setVillageFetchError(e.message || 'Failed to fetch villages');
        showToast('Error fetching villages:' + e.message);
      } finally {
        inFlightVillagesRef.current.delete(cacheKey);
        setIsFetchingVillages(false);
      }
    },
    [showToast]
  );

  const handleTehsilSelect = async (tehsil, options = {}) => {
    const { preserveVillage = false } = options;
    if (!selectedDistrict || !tehsil) return;

    const isSameTehsil =
      selectedTehsil?.tehsil_code_census === tehsil.tehsil_code_census;

    setSelectedTehsil(tehsil);

    // Update recent tehsils
    const updatedRecents = [
      tehsil.tehsil_code_census,
      ...recentTehsils.filter((code) => code !== tehsil.tehsil_code_census),
    ].slice(0, 10);

    setRecentTehsils(updatedRecents);
    localStorage.setItem(RECENT_TEHSILS_KEY, JSON.stringify(updatedRecents));

    if (!isSameTehsil && !preserveVillage) {
      setSelectedVillage(null);
      setFasliYearData([]);
      fasliLoadedForRef.current = null;
      saveLastLocation(selectedDistrict, tehsil, null);
    } else {
      saveLastLocation(selectedDistrict, tehsil, selectedVillage);
    }

    setIsSearching(false);
    setSearchTerm('');

    if (isSameTehsil && villages.length > 0 && !villageFetchError) {
      return;
    }

    await fetchVillagesForTehsil(selectedDistrict, tehsil);
  };

  const fetchFasliForSelection = async (district, tehsil, village) => {
    if (!district || !tehsil || !village) return;
    const districtCode = district.district_code_census;
    const tehsilCode = tehsil.tehsil_code_census;
    const villageCode = getVillageCode(village);
    const key = `${districtCode}_${tehsilCode}_${villageCode}`;
    const cacheKey = `fasli_${key}`;

    if (fasliLoadedForRef.current === key && isFasliDataValid(fasliYearData)) {
      return;
    }

    // 1. Return from in-memory cache if less than 48 hours old
    const memoryCached = fasliCacheRef.current.get(cacheKey);
    if (
      memoryCached &&
      Date.now() - memoryCached.timestamp < FASLI_CACHE_TTL_MS &&
      isFasliDataValid(memoryCached.data)
    ) {
      fasliLoadedForRef.current = key;
      setFasliYearData(memoryCached.data);
      console.log('Fasli Data from in-memory cache', cacheKey, "-->", JSON.stringify(memoryCached.data, null, 2));
      return;
    }

    // 2. Return from IndexedDB / legacy localStorage cache if less than 48 hours old
    const storedFasli = await CacheService.get(cacheKey, FASLI_CACHE_TTL_MS);
    if (isFasliDataValid(storedFasli)) {
      fasliCacheRef.current.set(cacheKey, { data: storedFasli, timestamp: Date.now() });
      fasliLoadedForRef.current = key;
      setFasliYearData(storedFasli);
      return;
    }

    // 3. Deduplicate concurrent network fetches for the same district + tehsil + village
    fasliLoadedForRef.current = key;
    try {
      let requestPromise = inFlightFasliRef.current.get(cacheKey);
      if (!requestPromise) {
        requestPromise = BhulekhService.getFasliYears(
          districtCode,
          tehsilCode,
          villageCode
        );
        inFlightFasliRef.current.set(cacheKey, requestPromise);
      }

      const fasliData = await requestPromise;
      if (isFasliDataValid(fasliData)) {
        const entry = { data: fasliData, timestamp: Date.now() };
        fasliCacheRef.current.set(cacheKey, entry);
        await CacheService.set(cacheKey, fasliData);
      }
      setFasliYearData(fasliData);
    } catch (e) {
      fasliLoadedForRef.current = null;
      console.error('Error fetching fasli data', e);
    } finally {
      inFlightFasliRef.current.delete(cacheKey);
    }
  };

  const handleVillageSelect = async (village) => {
    const villageCode = getVillageCode(village);
    setSelectedVillage(village);

    // Update recent villages
    const updatedRecents = [
      villageCode,
      ...recentVillages.filter((code) => code !== villageCode),
    ].slice(0, 20);

    setRecentVillages(updatedRecents);
    localStorage.setItem(RECENT_VILLAGES_KEY, JSON.stringify(updatedRecents));
    saveLastLocation(selectedDistrict, selectedTehsil, village);

    setIsSearching(false);
    setSearchTerm('');
    setSearchBy('khasra');
    setSearchValue('');

    await fetchFasliForSelection(selectedDistrict, selectedTehsil, village);
  };

  const saveRecentLocation = (district, tehsil, village) => {
    if (!district || !tehsil || !village) return;
    const key = getLocationKey(district, tehsil, village);
    const entry = {
      district,
      tehsil,
      village,
      timestamp: Date.now()
    };

    setRecentLocations((prev) => {
      const updated = [
        entry,
        ...prev.filter(
          (item) => getLocationKey(item.district, item.tehsil, item.village) !== key
        )
      ].slice(0, 15);
      localStorage.setItem(RECENT_LOCATIONS_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const removeRecentLocation = useCallback((entry) => {
    if (!entry?.district || !entry?.tehsil || !entry?.village) return;
    const keyToRemove = getLocationKey(entry.district, entry.tehsil, entry.village);
    setRecentLocations((prev) => {
      const updated = prev.filter(
        (item) => getLocationKey(item.district, item.tehsil, item.village) !== keyToRemove
      );
      localStorage.setItem(RECENT_LOCATIONS_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const hydrateLocationFromParams = useCallback(
    async (districtCode, tehsilCode, villageCode) => {
      if (!districtCode || !tehsilCode || !villageCode) return false;

      if (
        selectedDistrict?.district_code_census === districtCode &&
        selectedTehsil?.tehsil_code_census === tehsilCode &&
        getVillageCode(selectedVillage) === villageCode
      ) {
        return true;
      }

      const district =
        districtsData.find((d) => d.district_code_census === districtCode) || null;
      if (!district) return false;

      const tehsilList = tehsilsData[districtCode] || [];
      const tehsil =
        tehsilList.find((t) => t.tehsil_code_census === tehsilCode) || null;
      if (!tehsil) return false;

      let village = null;
      const matchedRecent = recentLocations.find(
        (item) =>
          item.district?.district_code_census === districtCode &&
          item.tehsil?.tehsil_code_census === tehsilCode &&
          getVillageCode(item.village) === villageCode
      );
      if (matchedRecent) {
        village = matchedRecent.village;
      }

      const cacheKey = `village_${districtCode}_${tehsilCode}`;
      const cachedVillages =
        villageCacheRef.current.get(cacheKey) || (await CacheService.get(cacheKey));
      if (Array.isArray(cachedVillages) && cachedVillages.length > 0) {
        villageCacheRef.current.set(cacheKey, cachedVillages);
        setVillages(cachedVillages);
        if (!village) {
          village =
            cachedVillages.find((v) => getVillageCode(v) === villageCode) || null;
        }
      }

      if (!village) return false;

      setSelectedDistrict(district);
      setSelectedTehsil(tehsil);
      setSelectedVillage(village);
      saveLastLocation(district, tehsil, village);
      return true;
    },
    [selectedDistrict, selectedTehsil, selectedVillage, recentLocations]
  );

  const prepareSearchForProceed = () => {
    if (!selectedDistrict || !selectedTehsil || !selectedVillage) {
      return false;
    }

    saveLastLocation(selectedDistrict, selectedTehsil, selectedVillage);
    saveRecentLocation(selectedDistrict, selectedTehsil, selectedVillage);

    setIsSearching(false);
    setSearchTerm('');
    setSearchBy('khasra');
    setSearchValue('');

    if (!authCalledRef.current) {
      BhulekhService.authenticateByClick();
      authCalledRef.current = true;
    }

    fetchFasliForSelection(selectedDistrict, selectedTehsil, selectedVillage);
    return true;
  };

  const selectRecentLocation = (entry) => {
    if (!entry?.district || !entry?.tehsil || !entry?.village) return null;

    const district =
      districtsData.find(
        (d) => d.district_code_census === entry.district.district_code_census
      ) || entry.district;
    const tehsilList = tehsilsData[district.district_code_census] || [];
    const tehsil =
      tehsilList.find(
        (t) => t.tehsil_code_census === entry.tehsil.tehsil_code_census
      ) || entry.tehsil;
    const village = entry.village;

    const districtCode = district.district_code_census;
    const tehsilCode = tehsil.tehsil_code_census;
    const villageCode = getVillageCode(village);

    setSelectedDistrict(district);
    setSelectedTehsil(tehsil);
    setSelectedVillage(village);
    setVillageFetchError(null);

    const cacheKey = `village_${districtCode}_${tehsilCode}`;
    const cachedVillages = readJsonStorage(cacheKey, []);
    setVillages(Array.isArray(cachedVillages) ? cachedVillages : []);

    const updatedDistricts = [
      districtCode,
      ...recentDistricts.filter((code) => code !== districtCode)
    ].slice(0, 10);
    setRecentDistricts(updatedDistricts);
    localStorage.setItem(RECENT_DISTRICTS_KEY, JSON.stringify(updatedDistricts));

    const updatedTehsils = [
      tehsilCode,
      ...recentTehsils.filter((code) => code !== tehsilCode)
    ].slice(0, 10);
    setRecentTehsils(updatedTehsils);
    localStorage.setItem(RECENT_TEHSILS_KEY, JSON.stringify(updatedTehsils));

    const updatedVillages = [
      villageCode,
      ...recentVillages.filter((code) => code !== villageCode)
    ].slice(0, 20);
    setRecentVillages(updatedVillages);
    localStorage.setItem(RECENT_VILLAGES_KEY, JSON.stringify(updatedVillages));

    saveLastLocation(district, tehsil, village);
    saveRecentLocation(district, tehsil, village);

    setIsSearching(false);
    setSearchTerm('');
    setSearchBy('khasra');
    setSearchValue('');

    if (!authCalledRef.current) {
      BhulekhService.authenticateByClick();
      authCalledRef.current = true;
    }

    fetchFasliForSelection(district, tehsil, village);
    return { districtCode, tehsilCode, villageCode };
  };

  const uniqueByKhataKhasraUniqueCode = (list) => {
    const seen = new Set();

    return list.filter(item => {
      const key = JSON.stringify([
        (item.khataNumber || item.khata_number || item.khata_no || "").trim().toLowerCase(),
        (item.khasraNumber || item.khasra_no || item.khasra_number || "").trim().toLowerCase(),
        (item.uniqueCode || item.unique_code || "").trim().toLowerCase()
      ]);

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });
  }

  const tryShowInterstitial = () => {
    try {
      if (window.AndroidBridge) {
        if (typeof window.AndroidBridge.showInterstitial === 'function') {
          console.log("Calling showInterstitial ad");
          window.AndroidBridge.showInterstitial();
        }
      } else {
        console.warn("Could not show interstitial ad (AndroidBridge not found)");
      }
    } catch (e) {
      console.warn("Could not show interstitial ad (handled Java exception):", e.message);
    }
  };

  const uniqueOwners = (list) => {
    const seen = new Set();
    return list.filter((item) => {
      if (!item) return false;
      const key = JSON.stringify([
        (item.name || '').trim().toLowerCase(),
        (item.father || '').trim().toLowerCase(),
        String(item.village_code_census || '').trim().toLowerCase()
      ]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const waitForNextPaint = () =>
    new Promise((resolve) => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => setTimeout(resolve, 0));
      } else {
        setTimeout(resolve, 0);
      }
    });

  const resetSearchStatus = useCallback(() => {
    setSearchPhase('idle');
    setIsSearchingResults(false);
    setIsFetchingOwners(false);
  }, []);

  const fetchAllOwners = async (options = {}) => {
    const { forceRefresh = false } = options;
    if (!selectedDistrict || !selectedTehsil || !selectedVillage) {
      showToast("कृपया जिला, तहसील और ग्राम चुनें");
      return false;
    }

    const districtCode = selectedDistrict.district_code_census;
    const tehsilCode = selectedTehsil.tehsil_code_census;
    const villageCode = getVillageCode(selectedVillage);
    const cacheKey = `owners_${districtCode}_${tehsilCode}_${villageCode}`;

    tryShowInterstitial();

    if (!forceRefresh) {
      const memoryCached = ownersCacheRef.current.get(cacheKey);
      if (
        memoryCached &&
        Date.now() - memoryCached.timestamp < SEARCH_RESULT_CACHE_TTL_MS &&
        Array.isArray(memoryCached.data) &&
        memoryCached.data.length > 0
      ) {
        setSearchPhase('parsing');
        setAllOwners(memoryCached.data);
        await waitForNextPaint();
        return true;
      }

      setSearchPhase('parsing');
      await waitForNextPaint();
      const storedOwners = await CacheService.get(cacheKey, SEARCH_RESULT_CACHE_TTL_MS);
      if (Array.isArray(storedOwners) && storedOwners.length > 0) {
        ownersCacheRef.current.set(cacheKey, { data: storedOwners, timestamp: Date.now() });
        setAllOwners(storedOwners);
        return true;
      }
    }

    showToast("Searching...");
    setIsFetchingOwners(true);
    setSearchPhase('fetching');
    setAllOwners([]);

    let succeeded = false;
    try {
      const rawOwners = await BhulekhService.getAllOwnerSearchResult(
        districtCode,
        tehsilCode,
        villageCode,
        { raw: true }
      );
      setSearchPhase('parsing');
      await waitForNextPaint();

      const owners = await BhulekhService.parseSearchResultAsync(rawOwners);
      const uniqueOwnerList = uniqueOwners(owners);
      if (uniqueOwnerList.length > 0) {
        ownersCacheRef.current.set(cacheKey, { data: uniqueOwnerList, timestamp: Date.now() });
        await CacheService.set(cacheKey, uniqueOwnerList);
      }
      setAllOwners(uniqueOwnerList);
      succeeded = true;
      return true;
    } catch (e) {
      console.error("Error fetching all owners:", e);
      showToast("खोज में त्रुटि हुई");
      return false;
    } finally {
      setIsFetchingOwners(false);
      if (!succeeded) {
        setSearchPhase('idle');
      }
    }
  };

  const performSearch = async (overrideSearchBy, overrideSearchValue, options = {}) => {
    const { forceRefresh = false } = options;
    const activeSearchBy = overrideSearchBy ?? searchBy;
    const activeSearchValue = overrideSearchValue ?? searchValue;

    if (overrideSearchBy !== undefined) {
      setSearchBy(activeSearchBy);
    }
    if (overrideSearchValue !== undefined) {
      setSearchValue(activeSearchValue);
    }

    const trimmedValue = String(activeSearchValue ?? '').trim();
    if (!trimmedValue) {
      showToast("कृपया खसरा संख्या, खाता संख्या, नाम या भूमि का प्रकार चुनें");
      return false;
    }

    if (!selectedDistrict || !selectedTehsil || !selectedVillage) {
      showToast("कृपया जिला, तहसील और ग्राम चुनें");
      return false;
    }

    const districtCode = selectedDistrict.district_code_census;
    const tehsilCode = selectedTehsil.tehsil_code_census;
    const villageCode = getVillageCode(selectedVillage);
    const cacheKey = `searchresult_${districtCode}_${tehsilCode}_${villageCode}_${fasliYear}_${activeSearchBy}_${trimmedValue}`;

    console.log("searchBy = ", activeSearchBy, " searchValue = ", trimmedValue);
    tryShowInterstitial();

    if (!forceRefresh) {
      // 1. Check in-memory cache (30-day retention)
      const memoryCached = searchResultCacheRef.current.get(cacheKey);
      if (
        memoryCached &&
        Date.now() - memoryCached.timestamp < SEARCH_RESULT_CACHE_TTL_MS &&
        Array.isArray(memoryCached.data) &&
        memoryCached.data.length > 0
      ) {
        setSearchPhase('parsing');
        setLastSearchFromCache(true);
        setSearchResults(memoryCached.data);
        await waitForNextPaint();
        return true;
      }

      // 2. Check IndexedDB / legacy localStorage cache (30-day retention)
      setSearchPhase('parsing');
      setSearchResults([]);
      await waitForNextPaint();

      const storedResults = await CacheService.get(cacheKey, SEARCH_RESULT_CACHE_TTL_MS);
      if (Array.isArray(storedResults) && storedResults.length > 0) {
        searchResultCacheRef.current.set(cacheKey, { data: storedResults, timestamp: Date.now() });
        setLastSearchFromCache(true);
        setSearchResults(storedResults);
        return true;
      }
    }

    //showToast("खोज जारी है...");
    setIsSearchingResults(true);
    setSearchPhase('fetching');
    setLastSearchFromCache(false);
    setSearchResults([]);

    let succeeded = false;
    try {
      let rawResults = null;
      if (activeSearchBy === 'khasra') {
        rawResults = await BhulekhService.searchByKhasra(
          districtCode,
          tehsilCode,
          villageCode,
          trimmedValue,
          { raw: true }
        );
      } else if (activeSearchBy === 'khata') {
        rawResults = await BhulekhService.searchByKhata(
          districtCode,
          tehsilCode,
          villageCode,
          trimmedValue,
          { raw: true }
        );
      } else if (activeSearchBy === 'landType') {
        rawResults = await BhulekhService.searchByLandType(
          districtCode,
          tehsilCode,
          villageCode,
          trimmedValue,
          { raw: true }
        );
      } else {
        rawResults = await BhulekhService.searchByName(
          districtCode,
          tehsilCode,
          villageCode,
          trimmedValue,
          { raw: true }
        );
      }

      setSearchPhase('parsing');
      await waitForNextPaint();

      const parsedResults = await BhulekhService.parseSearchResultAsync(rawResults);
      const uniqueResults = uniqueByKhataKhasraUniqueCode(parsedResults);
      if (uniqueResults.length > 0) {
        const entry = { data: uniqueResults, timestamp: Date.now() };
        searchResultCacheRef.current.set(cacheKey, entry);
        await CacheService.set(cacheKey, uniqueResults);
      }
      setSearchResults(uniqueResults);
      succeeded = true;
      return true;
    } catch (e) {
      console.error("Error performing search:", e);
      showToast("खोज में त्रुटि हुई");
      return false;
    } finally {
      setIsSearchingResults(false);
      if (!succeeded) {
        setSearchPhase('idle');
      }
    }
  };

  const viewDetail = async (item) => {
    const khasraNumber = item.khasraNumber || item.khasra_no || item.khasra_number;
    const khataNumber = item.khataNumber || item.khata_number || item.khata_no;
    const uniqueCode = item.uniqueCode || item.unique_code;

    showToast("विवरण लोड हो रहा है...");
    try {
      const html = await BhulekhService.generateHTMLRoR(
        selectedDistrict,
        selectedTehsil,
        selectedVillage,
        item,
        khasraNumber,
        khataNumber,
        uniqueCode,
        fasliYearData
      );

      if (html) {
        setDetailHtml(html);
        try {
          sessionStorage.setItem(DETAIL_HTML_SESSION_KEY, html);
        } catch {
          // Ignore sessionStorage quota errors
        }
        return true;
      } else {
        showToast("विवरण प्राप्त करने में विफल");
        return false;
      }
    } catch (error) {
      console.error("Error fetching detail:", error);
      showToast("त्रुटि: विवरण प्राप्त नहीं किया जा सका");
      return false;
    }
  };

  const clearHistory = async () => {
    // Clear state
    setRecentDistricts([]);
    setRecentTehsils([]);
    setRecentVillages([]);
    setRecentLocations([]);
    setSelectedDistrict(null);
    setSelectedTehsil(null);
    setSelectedVillage(null);
    setVillages([]);
    setFasliYearData([]);
    setVillageFetchError(null);
    fasliLoadedForRef.current = null;

    // Clear localStorage & sessionStorage
    localStorage.removeItem(RECENT_DISTRICTS_KEY);
    localStorage.removeItem(RECENT_TEHSILS_KEY);
    localStorage.removeItem(RECENT_VILLAGES_KEY);
    localStorage.removeItem(RECENT_LOCATIONS_KEY);
    localStorage.removeItem(LAST_LOCATION_KEY);
    try {
      sessionStorage.removeItem(DETAIL_HTML_SESSION_KEY);
    } catch {
      // Ignore
    }

    // Clear all village, fasli, owners, and search result caches
    villageCacheRef.current.clear();
    inFlightVillagesRef.current.clear();
    fasliCacheRef.current.clear();
    inFlightFasliRef.current.clear();
    searchResultCacheRef.current.clear();
    ownersCacheRef.current.clear();
    await CacheService.clearCaches(['village_', 'fasli_', 'searchresult_', 'owners_']);

    showToast("Search history cleared!");
  };

  const resetSelection = () => {
    setSelectedDistrict(null);
    setSelectedTehsil(null);
    setSelectedVillage(null);
    setVillages([]);
    setFasliYearData([]);
    setVillageFetchError(null);
    fasliLoadedForRef.current = null;
    saveLastLocation(null, null, null);
    setSearchTerm('');
    setIsSearching(false);
  };

  return {
    // State
    selectedDistrict,
    selectedTehsil,
    selectedVillage,
    villages,
    fasliYearData,
    fasliYear,
    searchTerm,
    isSearching,
    searchBy,
    searchValue,
    searchResults,
    allOwners,
    selectedResult,
    detailHtml,
    isSearchingResults,
    isFetchingOwners,
    searchPhase,
    lastSearchFromCache,
    isFetchingVillages,
    villageFetchError,
    toast,
    theme,
    recentDistricts,
    recentTehsils,
    recentVillages,
    recentLocations,

    // Computed
    filteredDistricts,
    filteredTehsils,
    filteredVillages,
    getFilteredDistricts,
    getFilteredTehsils,
    getFilteredVillages,

    // Setters
    setSearchTerm,
    setIsSearching,
    setFasliYear,
    setSearchBy,
    setSearchValue,
    setSelectedResult,
    // Actions
    handleDistrictSelect,
    handleTehsilSelect,
    handleVillageSelect,
    fetchVillagesForTehsil,
    prepareSearchForProceed,
    selectRecentLocation,
    removeRecentLocation,
    hydrateLocationFromParams,
    performSearch,
    fetchAllOwners,
    resetSearchStatus,
    viewDetail,
    resetSelection,
    showToast,
    clearHistory,
    toggleTheme
  };
};
