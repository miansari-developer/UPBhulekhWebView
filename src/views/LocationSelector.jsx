import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBhulekh } from '../hooks/useBhulekh';
import { ChevronRightIcon, CloseIcon } from '../components/Layout';
import LocationSelectorBottomSheet from '../components/LocationSelectorBottomSheet';

const LocationPinIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
  </svg>
);

const CheckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
  </svg>
);

const HistoryIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
    <path d="M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z" />
  </svg>
);

const getVillageCode = (village) =>
  village?.village_code_census || village?.vcode || '';

const getVillageName = (village) =>
  village?.vname || village?.village_name || '';

const getVillageEnglishName = (village) =>
  village?.vname_eng || village?.village_name_english || village?.tname_eng || '';

const formatOneLine = (hindiName, englishName, code) => {
  const parts = [];
  if (hindiName) parts.push(hindiName);
  if (englishName) parts.push(`(${englishName})`);
  const namePart = parts.join(' ');
  if (namePart && code) return `${namePart} - ${code}`;
  return namePart || code || '';
};

const LocationSelector = () => {
  const {
    selectedDistrict,
    selectedTehsil,
    selectedVillage,
    recentLocations,
    prepareSearchForProceed,
    selectRecentLocation,
    removeRecentLocation,
    showToast
  } = useBhulekh();
  const navigate = useNavigate();

  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [initialTab, setInitialTab] = useState('district');

  const openSelector = (tab) => {
    if (tab === 'tehsil' && !selectedDistrict) {
      showToast('कृपया पहले जिला चुनें');
      setInitialTab('district');
      setIsSheetOpen(true);
      return;
    }

    if (tab === 'village' && !selectedDistrict) {
      showToast('कृपया पहले जिला चुनें');
      setInitialTab('district');
      setIsSheetOpen(true);
      return;
    }

    if (tab === 'village' && !selectedTehsil) {
      showToast('कृपया पहले तहसील चुनें');
      setInitialTab('tehsil');
      setIsSheetOpen(true);
      return;
    }

    setInitialTab(tab);
    setIsSheetOpen(true);
  };

  const canProceed = Boolean(selectedDistrict && selectedTehsil && selectedVillage);

  const onProceed = () => {
    if (!canProceed) {
      showToast('कृपया जिला, तहसील और ग्राम चुनें');
      return;
    }

    const ready = prepareSearchForProceed();
    if (!ready) return;

    const districtCode = selectedDistrict.district_code_census;
    const tehsilCode = selectedTehsil.tehsil_code_census;
    const villageCode = getVillageCode(selectedVillage);
    navigate(`/district/${districtCode}/tehsil/${tehsilCode}/village/${villageCode}/search`);
  };

  const onRecentLocationClick = (entry) => {
    const target = selectRecentLocation(entry);
    if (!target) return;
    navigate(`/district/${target.districtCode}/tehsil/${target.tehsilCode}/village/${target.villageCode}/search`);
  };

  const villageDisplayCode = selectedVillage?.vcode || selectedVillage?.village_code_census || '';
  const villageDisplayText = formatOneLine(
    getVillageName(selectedVillage),
    getVillageEnglishName(selectedVillage),
    villageDisplayCode
  );

  return (
    <div className="location-selector-page">
      <div className="location-selector-card">
        <div className="location-selector-header">
          <div className="location-selector-icon">
            <LocationPinIcon />
          </div>
          <div>
            <h2 className="location-selector-title">अपना स्थान चुनें</h2>
            <p className="location-selector-subtitle">
              खतौनी खोजने के लिए जिला, तहसील और ग्राम का चयन करें
            </p>
          </div>
        </div>

        <div className="location-fields">
          <button
            type="button"
            className={`location-field ${selectedDistrict ? 'filled' : ''}`}
            onClick={() => openSelector('district')}
          >
            <div className={`location-step-badge ${selectedDistrict ? 'completed' : ''}`}>
              {selectedDistrict ? <CheckIcon /> : '1'}
            </div>
            <div className="location-field-content">
              <span className="location-field-label">जिला (District)</span>
              {selectedDistrict ? (
                <span className="location-field-value">
                  {formatOneLine(
                    selectedDistrict.district_name,
                    selectedDistrict.district_name_english,
                    selectedDistrict.district_code_census
                  )}
                </span>
              ) : (
                <span className="location-field-placeholder">जिला चुनने के लिए टैप करें</span>
              )}
            </div>
            <ChevronRightIcon />
          </button>

          <button
            type="button"
            className={`location-field ${selectedTehsil ? 'filled' : ''} ${!selectedDistrict ? 'muted' : ''}`}
            onClick={() => openSelector('tehsil')}
          >
            <div className={`location-step-badge ${selectedTehsil ? 'completed' : ''}`}>
              {selectedTehsil ? <CheckIcon /> : '2'}
            </div>
            <div className="location-field-content">
              <span className="location-field-label">तहसील (Tehsil)</span>
              {selectedTehsil ? (
                <span className="location-field-value">
                  {formatOneLine(
                    selectedTehsil.tehsil_name,
                    selectedTehsil.tehsil_name_english,
                    selectedTehsil.tehsil_code_census
                  )}
                </span>
              ) : (
                <span className="location-field-placeholder">
                  {selectedDistrict ? 'तहसील चुनने के लिए टैप करें' : 'पहले जिला चुनें'}
                </span>
              )}
            </div>
            <ChevronRightIcon />
          </button>

          <button
            type="button"
            className={`location-field ${selectedVillage ? 'filled' : ''} ${!selectedTehsil ? 'muted' : ''}`}
            onClick={() => openSelector('village')}
          >
            <div className={`location-step-badge ${selectedVillage ? 'completed' : ''}`}>
              {selectedVillage ? <CheckIcon /> : '3'}
            </div>
            <div className="location-field-content">
              <span className="location-field-label">ग्राम (Village)</span>
              {selectedVillage ? (
                <span className="location-field-value">{villageDisplayText}</span>
              ) : (
                <span className="location-field-placeholder">
                  {selectedTehsil ? 'ग्राम चुनने के लिए टैप करें' : 'पहले तहसील चुनें'}
                </span>
              )}
            </div>
            <ChevronRightIcon />
          </button>
        </div>

        <button
          type="button"
          className="submit-button location-proceed-button"
          disabled={!canProceed}
          onClick={onProceed}
        >
          आगे बढ़ें
        </button>

        {recentLocations.length > 0 && (
          <section className="recent-locations-section" aria-label="पिछले खोजे गए स्थान">
            <h3 className="recent-locations-title">पिछले खोजे गए स्थान</h3>
            <div className="recent-locations-list">
              {recentLocations.map((entry) => {
                const distCode = entry.district?.district_code_census || '';
                const tehCode = entry.tehsil?.tehsil_code_census || '';
                const vilCode = entry.village?.vcode || entry.village?.village_code_census || '';
                const key = `${distCode}_${tehCode}_${getVillageCode(entry.village)}`;
                const villageTitle = formatOneLine(
                  getVillageName(entry.village),
                  getVillageEnglishName(entry.village),
                  vilCode
                );
                const parentText = [
                  entry.district?.district_name,
                  entry.tehsil?.tehsil_name
                ]
                  .filter(Boolean)
                  .join(' » ');

                return (
                  <div key={key} className="recent-location-row">
                    <button
                      type="button"
                      className="recent-location-item"
                      onClick={() => onRecentLocationClick(entry)}
                    >
                      <div className="recent-location-icon">
                        <HistoryIcon />
                      </div>
                      <div className="location-field-content">
                        <span className="recent-location-title">{villageTitle}</span>
                        <span className="recent-location-subtitle">{parentText}</span>
                      </div>
                      <ChevronRightIcon />
                    </button>
                    <button
                      type="button"
                      className="recent-location-delete"
                      onClick={() => removeRecentLocation(entry)}
                      aria-label="स्थान हटाएं"
                      title="हटाएं"
                    >
                      <CloseIcon />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {isSheetOpen && (
        <LocationSelectorBottomSheet
          initialTab={initialTab}
          onClose={() => setIsSheetOpen(false)}
        />
      )}
    </div>
  );
};

export default LocationSelector;
