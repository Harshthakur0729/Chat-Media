import { Navigate } from "react-router-dom";
const IsGuest = ({ children }) => {
    const userToken = localStorage.getItem("Token");
    if (userToken) {
        return <Navigate to="/" replace />;
    }
    return children;
};

export default IsGuest;
