import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBhulekh } from '../hooks/useBhulekh';
import { ChevronRightIcon } from '../components/Layout';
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
    prepareSearchForProceed,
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
