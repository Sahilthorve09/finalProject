const universities = [];

export function universityExists(name) {
  return universities.some(u => u.name.toLowerCase() === name.toLowerCase());
}

export function addUniversity(data) {
  universities.push({ ...data, licenseId: null });
}

export function updateUniversityLicense(name, licenseId) {
  const uni = universities.find(u => u.name === name);
  if (uni) {
    uni.licenseId = licenseId;
  }
}
