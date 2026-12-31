import landTypes from '../assets/landTypes.json';

const LandTypeKeyboard = ({ value, onSelect }) => {
  const selectedItem = landTypes.find((item) => item.land_type === value) || null;

  return (
    <div className="land-type-keyboard-container">
      <div className="land-type-desc-box">
        {selectedItem ? (
          <>
            <span className="land-type-desc-label">श्रेणी {selectedItem.land_type}</span>
            <p className="land-type-desc-text">{selectedItem.land_type_desc}</p>
          </>
        ) : (
          <p className="land-type-desc-placeholder">
            भूमि का प्रकार (श्रेणी) चुनने के लिए नीचे किसी कुंजी पर टैप करें
          </p>
        )}
      </div>

      <div className="land-type-keyboard-grid">
        {landTypes.map((item) => {
          const isSelected = item.land_type === value;
          return (
            <button
              key={item.land_type_id}
              type="button"
              className={`land-type-keyboard-key ${isSelected ? 'active' : ''}`}
              onClick={() => onSelect(item)}
              title={item.land_type_desc}
            >
              {item.land_type}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default LandTypeKeyboard;
