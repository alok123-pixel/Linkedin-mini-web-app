import Comment from "../models/comment.model.js";
import Post from "../models/post.model.js";
import { createNotification } from "../utils/createNotification.js";
import { attachAuthorProfileImages } from "../utils/authorProfileEnrichment.js";
import { emitToPostRoom } from "../config/socket.js";


// Add comment
export const addComment = async(req,res,next)=>{
    try {
        
     const {id} = req.params;
     const {content} = req.body;

     if(!content || !content.trim()){
          return res.status(400).json({
              success:false,
              message: 'comment is required'
          })
     }

     // check whether post exist and is active

     const post = await Post.findOne({_id:id, status: 'active'})

     if(!post){
        return res.status(400).json({success:false,message: 'post not found or unavailable'})
     }

     const comment = await Comment.create({
          post: id,
          author: req.user._id,
          content: content.trim(),
     });

     await createNotification({
       recipient: post.author,
       actor: req.user._id,
       type: "comment",
       message: `${req.user.name} commented on your post`,
       link: `/feed?postId=${post._id}&openComments=true`,
       entityType: "post",
       entityId: post._id,
     });

     await comment.populate('author','name email role');
     const [enrichedComment] = await attachAuthorProfileImages([comment.toObject()]);
     const totalComments = await Comment.countDocuments({ post: id });

     emitToPostRoom(id, "comment:new", {
       postId: id.toString(),
       comment: enrichedComment,
       totalComments,
     });

     return res.status(201).json({
       success: true,
       message: 'comment added successfully',
       comment: enrichedComment,
       totalComments,
     });



    } catch (error) {
        next(error)
    }
}


// fetching the commets for the post

export const getPostComments = async(req,res,next) =>{
      try {
        
        const {id} = req.params;
        const post = await Post.findOne({
            _id: id,
            status: 'active',
        })

        if(!post){
            return res.status(404).json({success:false,message:'Post not found or unavailable'})
        }

        const comments = await Comment.find({post: id})
            .populate('author', 'name email role')
            .sort({ createdAt: -1 })
            .lean();

        const enrichedComments = await attachAuthorProfileImages(comments);

        return res.status(200).json({success:true,totalcomments:enrichedComments.length,comments:enrichedComments});

      } catch (error) {
           next(error) 
      }
}

// Delete own comment

export const delteComment = async(req,res,next) =>{
       try {
        
         const{commentId} = req.params;
         const comment = await Comment.findById(commentId);

         if(!comment){
             return res.status(404).json({success:false,message: 'comment not found'});
         }

         if(comment.author.toString() !== req.user._id.toString()){
             return res.status(403).json({success:false,message:'you are not allowed to delete this comment'})
         }

         const postId = comment.post.toString();
         await comment.deleteOne();

         const totalComments = await Comment.countDocuments({ post: postId });
         emitToPostRoom(postId, "comment:deleted", {
           postId,
           commentId: commentId.toString(),
           totalComments,
         });

         return res.status(200).json({
           success: true,
           message: 'comment deleted successfully',
           totalComments,
         });

       }  
       
       catch (error) {
           next(error)
       }

}