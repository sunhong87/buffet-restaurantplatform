export const isMobileDevice = (): boolean => {
    // Basic heuristic using navigator User-Agent or viewport width
    const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const isMobileWidth = window.innerWidth <= 768; // Standard tablet/mobile breakpoint
    return isMobileUA || isMobileWidth;
};
