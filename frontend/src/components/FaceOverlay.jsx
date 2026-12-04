import React from 'react';
export const FaceOverlay = ({ promptText = "Center your face inside the golden oval" }) => {
    return (<>
      <div className="face-oval-guide"/>
      <div className="face-guide-prompt">
        {promptText}
      </div>
    </>);
};
