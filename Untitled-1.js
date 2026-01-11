useEffect(() => {
  return () => {
    // Cleanup all preview URLs on unmount
    files.forEach(fileObj => {
      if (fileObj.preview) {
        URL.revokeObjectURL(fileObj.preview);
      }
    });
  };
}, [files]);