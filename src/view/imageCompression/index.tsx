import React, { FC, memo, useRef, useState } from 'react'
import UploadDom from './_/uploadDom'
import { Button } from 'antd'
import ImageList from './_/imageList'
const View: FC<any> = (props) => {
  const imageListRef = useRef<any>(null)
  const onBeforeUpload = (imageData: any) => {
    const { width, height } = imageData
    const newImageData = {
      ...imageData,
      editWidth: width,
      editHeight: height,
      isFixedRatio: true,
      selectImage: 'original',
    }
    const imageDataListData = imageListRef.current.form.getFieldValue('imageDataList') || []
    imageListRef.current.form.setFieldsValue({
      imageDataList: [...imageDataListData, newImageData],
    })
  }

  return (
    <div>
      <UploadDom onBeforeUpload={onBeforeUpload} />
      <ImageList ref={imageListRef} />
    </div>
  )
}
export default memo(View)
