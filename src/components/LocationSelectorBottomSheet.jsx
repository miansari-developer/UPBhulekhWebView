import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useBhulekh } from '../hooks/useBhulekh';
import { SearchIcon, CloseIcon } from './Layout';

const CheckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
  </svg>
);

const getVillageCode = (village) =>
  village?.village_code_census || village?.vcode || '';

const getVillageName = (village) =>
  village?.vname || village?.village_name || '';

const TAB_PLACEHOLDERS = {
  district: 'जिला खोजें...',
  tehsil: 'तहसील खोजें...',
  village: 'ग्राम खोजें...'
};

const LocationSelectorBottomSheet = ({ initialTab = 'district', onClose }) => {
  const {
    selectedDistrict,
    selectedTehsil,
    selectedVillage,
    recentDistricts,
    recentTehsils,
    recentVillages,
    getFilteredDistricts,
    getFilteredTehsils,
    getFilteredVillages,
    handleDistrictSelect,
    handleTehsilSelect,
    handleVillageSelect,
    fetchVillagesForTehsil,
    villages,
    isFetchingVillages,
    villageFetchError
  } = useBhulekh();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [tabQueries, setTabQueries] = useState({
    district: '',
    tehsil: '',
    village: ''
  });
  const searchInputRef = useRef(null);
  const listBodyRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (
      initialTab === 'village' &&
      selectedDistrict &&
      selectedTehsil &&
      villages.length === 0 &&
      !isFetchingVillages &&
      !villageFetchError
    ) {
      fetchVillagesForTehsil(selectedDistrict, selectedTehsil);
    }
    // Only trigger on mount when opening directly to the village tab
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentQuery = tabQueries[activeTab] || '';

  const setCurrentQuery = (value) => {
    setTabQueries((prev) => ({
      ...prev,
      [activeTab]: value
    }));
  };

  useEffect(() => {
    if (listBodyRef.current) {
      listBodyRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  const switchTab = (tab) => {
    if (tab === 'tehsil' && !selectedDistrict) return;
    if (tab === 'village' && !selectedTehsil) return;

    setActiveTab(tab);

    if (
      tab === 'village' &&
      selectedDistrict &&
      selectedTehsil &&
      villages.length === 0 &&
      !isFetchingVillages
    ) {
      fetchVillagesForTehsil(selectedDistrict, selectedTehsil);
    }
  };

  const onDistrictClick = (district) => {
    const isChanged =
      selectedDistrict?.district_code_census !== district.district_code_census;

    handleDistrictSelect(district);

    if (isChanged) {
      setTabQueries((prev) => ({
        ...prev,
        tehsil: '',
        village: ''
      }));
    }

    setActiveTab('tehsil');
  };

  const onTehsilClick = (tehsil) => {
    const isChanged =
      selectedTehsil?.tehsil_code_census !== tehsil.tehsil_code_census;

    if (isChanged) {
      setTabQueries((prev) => ({
        ...prev,
        village: ''
      }));
    }

    setActiveTab('village');
    handleTehsilSelect(tehsil);
  };

  const onVillageClick = (village) => {
    handleVillageSelect(village);
    onClose();
  };

  const filteredDistricts = getFilteredDistricts(tabQueries.district);
  const filteredTehsils = getFilteredTehsils(tabQueries.tehsil);
  const filteredVillages = getFilteredVillages(tabQueries.village);

  const recentDistrictSet = new Set(recentDistricts);
  const recentTehsilSet = new Set(recentTehsils);
  const recentVillageSet = new Set(recentVillages);
  const selectedVillageCode = getVillageCode(selectedVillage);

  const renderDistrictList = () => {
    if (filteredDistricts.length === 0) {
      return (
        <div className="empty-state">
          &quot;{tabQueries.district}&quot; से मेल खाने वाला कोई जिला नहीं मिला
        </div>
      );
    }

    return filteredDistricts.map((district, index) => {
      const code = district.district_code_census;
      const isSelected = selectedDistrict?.district_code_census === code;
      const isRecent = !isSelected && recentDistrictSet.has(code);

      return (
        <div key={code}>
          <div
            className={`sheet-list-item ${isSelected ? 'selected' : ''}`}
            onClick={() => onDistrictClick(district)}
          >
            <div className={`serial-number ${isSelected ? 'selected' : ''}`}>
              {isSelected ? <CheckIcon /> : index + 1}
            </div>
            <div className="item-text">
              <div className="sheet-item-title-row">
                <span className="primary-text">{district.district_name}</span>
                {isSelected && <span className="sheet-badge selected">चयनित</span>}
                {isRecent && <span className="sheet-badge recent">हाल ही में</span>}
              </div>
              <span className="secondary-text">
                {code} - {district.district_name_english}
              </span>
            </div>
          </div>
          {index < filteredDistricts.length - 1 && <div className="list-divider" />}
        </div>
      );
    });
  };

  const renderTehsilList = () => {
    if (filteredTehsils.length === 0) {
      return (
        <div className="empty-state">
          &quot;{tabQueries.tehsil}&quot; से मेल खाने वाली कोई तहसील नहीं मिली
        </div>
      );
    }

    return filteredTehsils.map((tehsil, index) => {
      const code = tehsil.tehsil_code_census;
      const isSelected = selectedTehsil?.tehsil_code_census === code;
      const isRecent = !isSelected && recentTehsilSet.has(code);

      return (
        <div key={code}>
          <div
            className={`sheet-list-item ${isSelected ? 'selected' : ''}`}
            onClick={() => onTehsilClick(tehsil)}
          >
            <div className={`serial-number ${isSelected ? 'selected' : ''}`}>
              {isSelected ? <CheckIcon /> : index + 1}
            </div>
            <div className="item-text">
              <div className="sheet-item-title-row">
                <span className="primary-text">{tehsil.tehsil_name}</span>
                {isSelected && <span className="sheet-badge selected">चयनित</span>}
                {isRecent && <span className="sheet-badge recent">हाल ही में</span>}
              </div>
              <span className="secondary-text">
                {code} - {tehsil.tehsil_name_english}
              </span>
            </div>
          </div>
          {index < filteredTehsils.length - 1 && <div className="list-divider" />}
        </div>
      );
    });
  };

  const renderVillageList = () => {
    if (villageFetchError) {
      return (
        <div className="empty-state sheet-error-state">
          <p className="sheet-error-text">{villageFetchError}</p>
          <button
            className="search-button"
            onClick={() => {
              if (window.AndroidBridge && typeof window.AndroidBridge.showInterstitial === 'function') {
                window.AndroidBridge.showInterstitial();
              }
              fetchVillagesForTehsil(selectedDistrict, selectedTehsil);
            }}
          >
            पुनः प्रयास करें
          </button>
        </div>
      );
    }

    if (isFetchingVillages && filteredVillages.length === 0) {
      return (
        <div className="empty-state" style={{ height: '240px' }}>
          <div className="loading-container" style={{ padding: 0 }}>
            <div className="spinner" />
            <p>गाँव लोड हो रहे हैं...</p>
          </div>
        </div>
      );
    }

    if (filteredVillages.length === 0) {
      return (
        <div className="empty-state">
          &quot;{tabQueries.village}&quot; से मेल खाने वाले कोई गाँव नहीं मिले
        </div>
      );
    }

    return filteredVillages.map((village, index) => {
      const code = getVillageCode(village);
      const nameHi = getVillageName(village);
      const isSelected = Boolean(selectedVillageCode) && code === selectedVillageCode;
      const isRecent = !isSelected && recentVillageSet.has(code);
      const displayCode = village.vcode || village.village_code_census || index;

      return (
        <div key={code || displayCode}>
          <div
            className={`sheet-list-item ${isSelected ? 'selected' : ''}`}
            onClick={() => onVillageClick(village)}
          >
            <div className={`serial-number ${isSelected ? 'selected' : ''}`}>
              {isSelected ? <CheckIcon /> : index + 1}
            </div>
            <div className="item-text">
              <div className="sheet-item-title-row">
                <span className="primary-text">{nameHi}</span>
                {isSelected && <span className="sheet-badge selected">चयनित</span>}
                {isRecent && <span className="sheet-badge recent">हाल ही में</span>}
              </div>
              <span className="secondary-text">
                {displayCode}
                {village.pname ? ` (${village.pname})` : ''}
              </span>
            </div>
          </div>
          {index < filteredVillages.length - 1 && <div className="list-divider" />}
        </div>
      );
    });
  };

  return createPortal(
    <div className="bottom-sheet-root">
      <div className="bottom-sheet-overlay" onClick={onClose} />
      <div
        className="bottom-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="स्थान चुनें"
      >
        <div className="bottom-sheet-handle-wrap">
          <div className="bottom-sheet-handle" />
        </div>

        <div className="bottom-sheet-header">
          <h2 className="bottom-sheet-title">स्थान चुनें</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div className="bottom-sheet-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'district'}
            className={`sheet-tab ${activeTab === 'district' ? 'active' : ''}`}
            onClick={() => switchTab('district')}
          >
            <span className="sheet-tab-label">जिला</span>
            <span className="sheet-tab-value">
              {selectedDistrict?.district_name || 'चुनें'}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tehsil'}
            disabled={!selectedDistrict}
            className={`sheet-tab ${activeTab === 'tehsil' ? 'active' : ''}`}
            onClick={() => switchTab('tehsil')}
          >
            <span className="sheet-tab-label">तहसील</span>
            <span className="sheet-tab-value">
              {selectedTehsil?.tehsil_name || 'चुनें'}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'village'}
            disabled={!selectedTehsil}
            className={`sheet-tab ${activeTab === 'village' ? 'active' : ''}`}
            onClick={() => switchTab('village')}
          >
            <span className="sheet-tab-label">ग्राम</span>
            <span className="sheet-tab-value">
              {getVillageName(selectedVillage) || 'चुनें'}
            </span>
          </button>
        </div>

        <div className="bottom-sheet-search">
          <SearchIcon />
          <input
            ref={searchInputRef}
            type="text"
            className="sheet-search-input"
            placeholder={TAB_PLACEHOLDERS[activeTab]}
            value={currentQuery}
            onChange={(e) => setCurrentQuery(e.target.value)}
          />
          {currentQuery && (
            <button
              type="button"
              className="sheet-search-clear"
              onClick={() => {
                setCurrentQuery('');
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
            >
              <CloseIcon />
            </button>
          )}
        </div>

        <div className="bottom-sheet-body" ref={listBodyRef}>
          {activeTab === 'district' && renderDistrictList()}
          {activeTab === 'tehsil' && renderTehsilList()}
          {activeTab === 'village' && renderVillageList()}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default LocationSelectorBottomSheet;
