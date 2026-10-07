import React from 'react';

function LossLandscape3D() {
  return (
    <div style={styles.container}>
      <h3>3D Loss Landscape</h3>
      <p style={{ color: '#94a3b8' }}>Interact with the hyperparameter performance surface.</p>
    </div>
  );
}

const styles = {
  container: {
    padding: '1.5rem',
    border: '1px solid #334155',
    borderRadius: '8px',
    backgroundColor: '#1e293b',
    color: '#f8fafc',
  }
};

export default LossLandscape3D;
