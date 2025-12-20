import multer from "multer"
import { CloudinaryStorage } from "multer-storage-cloudinary"
import { v2 as cloudinary } from "cloudinary"

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
})


const profileStorage = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => ({
        folder: "User Profile Images",
        format: file.mimetype.split("/")[1],
        public_id: `${Date.now()}-${Math.round(Math.random() * 1e9)}`,
    }),
});

export const upload = multer({
    storage: profileStorage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = ["image/jpeg", "image/png", "image/webp"];
        if (!allowed.includes(file.mimetype)) {
            return cb(new Error("Only .jpeg, .png, .webp files allowed!"), false);
        }
        cb(null, true);
    },
});



const GroupPic = new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => ({
        folder: "Group Profile Images",
        format: file.mimetype.split("/")[1],
        public_id: `${Date.now()}-${Math.round(Math.random() * 1e9)}`,
    }),
});

export const GroupPicUpload = multer({
    storage: GroupPic,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = ["image/jpeg", "image/png", "image/webp"];
        if (!allowed.includes(file.mimetype)) {
            return cb(new Error("Only .jpeg, .png, .webp files allowed!"), false);
        }
        cb(null, true);
    },
});



export { cloudinary }