import { useModuleStore } from "../store/StoreGlobleState";

export const handleUpload = async (file: File | null) => {
  if (!file) {
    alert("No file selected!");
    return;
  }

  console.log("Uploading:", file.name);

  // Simulated backend response
  const response = {
    status: "Success",
    modules: [
      {
        id: 1,
        name: "Advanced Metallics 101",
        time: "09:00 AM",
        location: "Hall C",
        instructor: "Prof. Sterling",
      },
      {
        id: 2,
        name: "Workshop Lab: Casting",
        time: "11:30 AM",
        location: "Basement Forge",
        instructor: "Instructor Thorne",
      },
      {
        id: 3,
        name: "Structural Integrity Seminar",
        time: "02:00 PM",
        location: "Zoom",
        instructor: "Virtual Session",
      },
    ],
  };

  if (response.status === "Success") {
    const { setModules } = useModuleStore.getState();
    setModules(response.modules);
    console.log("Modules updated:", response.modules);
  }
};
