import { Navigate,Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({allowedRoles}) =>{
    const {user, loading} = useAuth()

    // checking the authentication
    if(loading){
        return(
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-lg font-medium text-gray-600">checking authentication please wait...</p>
            </div>
        );
    }


    //redirecting the unauthenticated user
    if(!user){
        return <Navigate to='/login' />
    }

    // check user role
    if(allowedRoles &&  !allowedRoles.includes(user.role)){
        return <Navigate to='/feed' />
    }

    return <Outlet/>;
}

export default ProtectedRoute;