import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },

    description: { type: String, default: "" },

    price: { type: Number, required: true, min: 0 },         // Giá gốc
    salePrice: { type: Number, min: 0 },                     // Giá sale

    images: [{ type: String }],                              // Danh sách ảnh

    category: { type: String, default: "general" },          // danh mục

    stock: { type: Number, default: 0, min: 0 },             // tồn kho

    colors: [{ type: String }],                              // màu
    sizes: [{ type: String }],                               // size

    isActive: { type: Boolean, default: true },              // sản phẩm đang bán?
  },
  { timestamps: true }
);

// format JSON trả về
productSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
  },
});

export const Product =
  mongoose.models.Product || mongoose.model("Product", productSchema);

export default Product;
