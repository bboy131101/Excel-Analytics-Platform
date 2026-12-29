import { createContext, useState, useContext, useEffect } from "react";
import { getSessionStorage, persistLocalFile, restoreLocalFile } from "./localFileStorage";

const LocalFileContext = createContext();
export const LocalFileProvider = ({ children }) => {
  const [localFile, setLocalFile] = useState(() => restoreLocalFile(getSessionStorage()));
  const [localFileStorage, setLocalFileStorage] = useState(() => localFile ? "session" : "none");

  useEffect(() => {
    setLocalFileStorage(persistLocalFile(getSessionStorage(), localFile));
  }, [localFile]);
  return (
    <LocalFileContext.Provider value={{ localFile, setLocalFile, localFileStorage }}>
      {children}
    </LocalFileContext.Provider>
  );
};

export const useLocalFile = () => useContext(LocalFileContext);
